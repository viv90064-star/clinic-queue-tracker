const {onCall,HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {randomUUID} = require("node:crypto");
const seed = require("./initial-queue.json");
initializeApp();

function bookingContext(request) {
  if (!request.auth || request.auth.token.receptionist) {
    throw new HttpsError("permission-denied","A patient session is required.");
  }
  const db = getFirestore();
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const doctor = request.data?.doctor || "1";
  if (!["1","2"].includes(doctor)) throw new HttpsError("invalid-argument","Unknown doctor.");
  const queueRef = db.doc(doctor === "1" ? "metadata/clinic_queue" : "metadata/clinic_queue_room2");
  const bookingRef = db.doc("patients/" + request.auth.uid + "/appointments/" + day + (doctor === "1" ? "" : "_2"));
  return {db,day,doctor,queueRef,bookingRef};
}

exports.bookAppointment = onCall(async request => {
  const {db,day,doctor,queueRef,bookingRef} = bookingContext(request);
  return db.runTransaction(async tx => {
    const [queue,booking] = await tx.getAll(queueRef,bookingRef);
    const initial = doctor === "1" ? {...seed.metadata,doctor_room:"Room 1",tokens:seed.sample_tokens} : {current_token:"",current_status:"idle",doctor_room:"Room 2",avg_mins_per_patient:6,tokens:[]};
    const state = queue.exists ? queue.data() : initial;
    if (!Array.isArray(state.tokens)) throw new HttpsError("failed-precondition","Invalid queue.");
    const existing = booking.data();
    if (existing && existing.status !== "cancelled" && state.tokens.some(t => t.booking_ref === existing.reference)) return existing.token;
    const next = Math.max(0,...state.tokens.map(t => Number(t.token_id))) + 1;
    if (!Number.isSafeInteger(next) || next > 999999) throw new HttpsError("resource-exhausted","Queue is full.");
    const token = String(next).padStart(3,"0");
    const reference = randomUUID();
    const order = Math.max(0,...state.tokens.map(t => t.order)) + 1;
    const tokens = [...state.tokens,{token_id:token,order,status:"waiting",booking_ref:reference}];
    const waiting = tokens.filter(t => t.status === "waiting");
    tx.set(queueRef,{...state,tokens,total_waiting:waiting.length,next_token:waiting[0].token_id,last_updated:new Date().toISOString()});
    if (existing) tx.set(bookingRef.parent.doc(existing.reference),existing);
    tx.set(bookingRef,{token,reference,day,doctor,status:"bookedStatus"});
    return token;
  });
});

exports.cancelAppointment = onCall(async request => {
  const {db,queueRef,bookingRef} = bookingContext(request);
  await db.runTransaction(async tx => {
    const [queue,booking] = await tx.getAll(queueRef,bookingRef);
    const visit = booking.data();
    if (!visit || visit.reference !== request.data.reference) throw new HttpsError("not-found","Visit not found.");
    if (visit.status === "cancelled") return;
    const state = queue.data();
    const token = state?.tokens?.find(t => t.booking_ref === visit.reference);
    if (token?.status !== "waiting") throw new HttpsError("failed-precondition","Visit is no longer waiting.");
    token.status = "cancelled";
    const waiting = state.tokens.filter(t => t.status === "waiting");
    tx.update(queueRef,{tokens:state.tokens,next_token:waiting[0]?.token_id || "None",total_waiting:waiting.length,last_updated:new Date().toISOString()});
    tx.update(bookingRef,{status:"cancelled"});
  });
  return true;
});
