const {onCall,HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {randomUUID} = require("node:crypto");
const seed = require("./initial-queue.json");
initializeApp();

exports.bookAppointment = onCall(async request => {
  if (!request.auth || request.auth.token.receptionist || !request.auth.token.email) {
    throw new HttpsError("permission-denied","A patient email account is required.");
  }
  const db = getFirestore();
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const queueRef = db.doc("metadata/clinic_queue");
  const bookingRef = db.doc("patients/" + request.auth.uid + "/appointments/" + day);
  return db.runTransaction(async tx => {
    const [queue,booking] = await tx.getAll(queueRef,bookingRef);
    const state = queue.exists ? queue.data() : {...seed.metadata,doctor_room:"Room 1",tokens:seed.sample_tokens};
    if (!Array.isArray(state.tokens)) throw new HttpsError("failed-precondition","Invalid queue.");
    const existing = booking.data();
    if (existing && state.tokens.some(t => t.booking_ref === existing.reference)) return existing.token;
    const next = Math.max(0,...state.tokens.map(t => Number(t.token_id))) + 1;
    if (!Number.isSafeInteger(next) || next > 999999) throw new HttpsError("resource-exhausted","Queue is full.");
    const token = String(next).padStart(3,"0");
    const reference = randomUUID();
    const order = Math.max(0,...state.tokens.map(t => t.order)) + 1;
    const tokens = [...state.tokens,{token_id:token,order,status:"waiting",booking_ref:reference}];
    const waiting = tokens.filter(t => t.status === "waiting");
    tx.set(queueRef,{...state,tokens,total_waiting:waiting.length,next_token:waiting[0].token_id,last_updated:new Date().toISOString()});
    tx.set(bookingRef,{token,reference,day});
    return token;
  });
});
