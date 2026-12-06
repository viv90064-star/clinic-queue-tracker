const ClinicBooking = (() => {
  function today() {
    return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  }
  function bookingKey(uid) {
    return "clinic_booking:" + uid + ":" + today() + (doctorId === "1" ? "" : "_2");
  }
  function historyKey(uid) { return "clinic_visits:" + uid; }
  function localVisits(uid) { return JSON.parse(localStorage.getItem(historyKey(uid)) || "[]"); }
  function remember(uid,visit) {
    const visits = localVisits(uid).filter(v => v.reference !== visit.reference);
    localStorage.setItem(historyKey(uid),JSON.stringify([visit,...visits]));
  }
  async function list(user) {
    const fb = await FirebaseBridge.initializeFirebase();
    if (!fb.isLive) return localVisits(user.uid);
    const {collection,getDocs} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
    const snapshot = await getDocs(collection(fb.db,"patients",user.uid,"appointments"));
    return snapshot.docs.map(doc => ({doctor:"1",status:"bookedStatus",...doc.data()})).sort((a,b) => b.day.localeCompare(a.day));
  }
  async function reserve() {
    const user = await ClinicAccounts.current();
    if (user?.role !== "patient") throw Error("roleError");
    const fb = await FirebaseBridge.initializeFirebase();
    if (fb.isLive) {
      const {getFunctions,httpsCallable} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-functions.js");
      const response = await httpsCallable(getFunctions(fb.app),"bookAppointment")({doctor:doctorId});
      return response.data;
    }
    return navigator.locks.request("clinic-queue-write",() => {
      const state = QueueService.getQueueState();
      const key = bookingKey(user.uid);
      let reference = localStorage.getItem(key);
      const existing = reference && state.tokens.find(t => t.booking_ref === reference);
      if (existing && existing.status !== "cancelled") {
        remember(user.uid,{day:today(),doctor:doctorId,token:existing.token_id,reference,status:"bookedStatus"});
        return existing.token_id;
      }
      reference = crypto.randomUUID();
      localStorage.setItem(key,reference);
      const next = Math.max(0,...state.tokens.map(t => Number(t.token_id))) + 1;
      if (!Number.isSafeInteger(next) || next > 999999) throw Error("failure");
      const token = String(next).padStart(3,"0");
      const order = Math.max(0,...state.tokens.map(t => t.order)) + 1;
      state.tokens.push({token_id:token,order,status:"waiting",booking_ref:reference});
      const waiting = state.tokens.filter(t => t.status === "waiting");
      state.total_waiting = waiting.length;
      state.next_token = waiting[0].token_id;
      QueueService.saveQueueState(state);
      remember(user.uid,{day:today(),doctor:doctorId,token,reference,status:"bookedStatus"});
      return token;
    });
  }
  async function cancel(visit) {
    const user = await ClinicAccounts.current();
    if (user?.role !== "patient" || visit.doctor !== doctorId || visit.day !== today()) throw Error("invalid");
    const fb = await FirebaseBridge.initializeFirebase();
    if (fb.isLive) {
      const {getFunctions,httpsCallable} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-functions.js");
      await httpsCallable(getFunctions(fb.app),"cancelAppointment")({doctor:doctorId,reference:visit.reference});
      return;
    }
    await navigator.locks.request("clinic-queue-write",() => {
      if (localStorage.getItem(bookingKey(user.uid)) !== visit.reference) throw Error("invalid");
      const state = QueueService.getQueueState();
      const token = state.tokens.find(t => t.booking_ref === visit.reference);
      if (token?.status !== "waiting") throw Error("failure");
      token.status = "cancelled";
      const waiting = state.tokens.filter(t => t.status === "waiting");
      state.total_waiting = waiting.length;
      state.next_token = waiting[0]?.token_id || "None";
      QueueService.saveQueueState(state);
      remember(user.uid,{...visit,status:"cancelled"});
    });
  }
  return {reserve,list,cancel,today};
})();
