const ClinicBooking = (() => {
  function today() {
    return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  }
  async function reserve() {
    const user = await ClinicAccounts.current();
    if (user?.role !== "patient") throw Error("roleError");
    const fb = await FirebaseBridge.initializeFirebase();
    if (fb.isLive) {
      const {getFunctions,httpsCallable} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-functions.js");
      const response = await httpsCallable(getFunctions(fb.app),"bookAppointment")();
      return response.data;
    }
    return navigator.locks.request("clinic-queue-write",() => {
      const state = QueueService.getQueueState();
      const key = "clinic_booking:" + user.uid + ":" + today();
      let reference = localStorage.getItem(key);
      const existing = reference && state.tokens.find(t => t.booking_ref === reference);
      if (existing) return existing.token_id;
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
      return token;
    });
  }
  return {reserve};
})();
