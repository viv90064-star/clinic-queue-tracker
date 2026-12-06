const byId = id => document.getElementById(id);
const msg = key => ClinicLanguage.get(key);
let member = null;
let selectedToken = new URLSearchParams(location.search).get("token") || "";
let notice = "";
let bookedToken = "";
let visits = [];
let refreshVersion = 0;
const clinicUrl = new URL("account.html",location.href);
clinicUrl.searchParams.set("doctor",doctorId);
byId("doctor").value = doctorId;
byId("doctor").onchange = () => {
  clinicUrl.searchParams.set("doctor",byId("doctor").value);
  location.assign(clinicUrl);
};
byId("bookingLink").href = clinicUrl.href;
byId("bookingLink").textContent = clinicUrl.href;
const qr = qrcode(0,"M");
qr.addData(clinicUrl.href);
qr.make();
byId("qr").innerHTML = qr.createSvgTag({cellSize:4,margin:16});
async function book() {
  bookedToken = await ClinicBooking.reserve();
  selectedToken = bookedToken;
  byId("token").value = bookedToken;
  notice = "booked";
}
byId("guest").onclick = () => perform(async () => {
  await ClinicAccounts.guest();
  await book();
});
function renderVisits() {
  const panel = byId("visitsPanel");
  panel.hidden = member?.role !== "patient";
  const list = byId("visits");
  list.replaceChildren();
  if (panel.hidden) return;
  if (!visits.length) list.textContent = msg("noVisits");
  for (const visit of visits) {
    const row = document.createElement("p");
    const here = visit.doctor === doctorId && visit.day === ClinicBooking.today();
    const token = here && QueueService.getQueueState().tokens.find(t => t.booking_ref === visit.reference);
    row.textContent = [visit.day,msg("doctor"+visit.doctor),"#"+visit.token,msg(token?.status || visit.status)].join(" · ");
    if (here && token?.status === "waiting") {
      row.append(" ",button("cancel",async () => {
        if (confirm(msg("confirmCancel"))) {
          await ClinicBooking.cancel(visit);
          selectedToken = "";
          notice = "cancelled";
        }
      }));
    }
    if (visit.day === ClinicBooking.today() && visit.status !== "cancelled") {
      const track = document.createElement("a");
      const url = new URL("account.html",location.href);
      url.searchParams.set("doctor",visit.doctor);
      url.searchParams.set("token",visit.token);
      track.href = url;
      track.textContent = msg("check");
      row.append(" ",track);
    }
    list.append(row);
  }
}
function button(label,action) {
  const element = document.createElement("button");
  element.textContent = msg(label);
  element.onclick = () => perform(action);
  return element;
}
let busy = false;
async function perform(action) {
  if (busy) return;
  busy = true;
  try {
    notice = "";
    await action();
  } catch (error) {
    const known = {exists:"exists",roleError:"roleError",invalid:"invalid","auth/email-already-in-use":"exists","auth/invalid-credential":"invalid","auth/wrong-password":"invalid","auth/user-not-found":"invalid"};
    notice = known[error.code] || known[error.message] || "failure";
  } finally {
    busy = false;
    await refresh();
  }
}
function renderLookup() {
  const output = byId("result");
  output.replaceChildren();
  if (!selectedToken) return;
  const info = QueueService.getTokenQueueInfo(selectedToken);
  if (!info) { output.textContent = msg("missing"); return; }
  output.textContent = "#" + info.tokenId + " · " + msg(info.status);
  if (info.status === "waiting") output.textContent += " · " + msg("ahead") + " " + info.patientsAhead + " · " + msg("wait") + " " + info.waitMinutesOnly + " " + msg("minutes");
  if (info.status === "waiting") {
    const average = Number(QueueService.getQueueState().avg_mins_per_patient) || 6;
    const estimate = new Date(Date.now() + info.patientsAhead * average * 60000);
    const clock = new Intl.DateTimeFormat(document.documentElement.lang,{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit"}).format(estimate);
    output.textContent += " · " + msg("eta") + " " + clock + " IST";
  }
  if (info.isYourTurn) output.textContent += " · " + msg("room") + " " + info.room;
}
function render() {
  ClinicLanguage.render();
  const staff = byId("role").value === "staff";
  byId("registerButton").hidden = staff;
  byId("staffDemo").hidden = !staff || FirebaseBridge.isFirebaseConfigured();
  byId("demoInfo").hidden = FirebaseBridge.isFirebaseConfigured();
  byId("authPanel").hidden = !!member;
  byId("memberPanel").hidden = !member;
  byId("feedback").textContent = notice ? msg(notice) + (notice === "booked" ? " #" + bookedToken : "") : "";
  if (member) {
    byId("identity").textContent = member.email;
    byId("memberTitle").textContent = msg(member.role);
    const actions = byId("memberActions");
    actions.replaceChildren();
    if (member.role === "staff") {
      const link = document.createElement("a");
      link.href = "index.html?tab=reception&doctor=" + doctorId;
      link.textContent = msg("openDesk");
      const state = QueueService.getQueueState();
      const summary = document.createElement("p");
      summary.textContent = msg("serving") + " " + (state.current_token ? "#" + state.current_token : "—") + " · " + msg("waitingCount") + " " + state.total_waiting;
      actions.append(summary);
      for (const token of state.tokens.filter(t => t.status === "waiting")) {
        const call = button("call",async () => {
          const result = await QueueService.callPatient(token.token_id);
          if (!result.success) throw Error("failure");
        });
        call.textContent += " #" + token.token_id;
        actions.append(call);
      }
      const more = document.createElement("p");
      more.append(link);
      actions.append(more);
    } else {
      const detail = document.createElement("p");
      detail.textContent = msg("sameDay");
      actions.append(detail,button("book",book));
    }
  }
  renderVisits();
  renderLookup();
}
async function refresh() {
  const version = ++refreshVersion;
  try {
    const user = await ClinicAccounts.current();
    const history = user?.role === "patient" ? await ClinicBooking.list(user) : [];
    if (version !== refreshVersion) return;
    member = user;
    visits = history;
  } catch {
    if (version !== refreshVersion) return;
    member = null; visits = []; notice = "failure";
  }
  render();
}
byId("role").onchange = render;
byId("loginForm").onsubmit = e => {
  e.preventDefault();
  const register = e.submitter === byId("registerButton");
  perform(async () => {
    await ClinicAccounts.signIn(byId("role").value,byId("email").value,byId("password").value,register);
    byId("password").value = "";
  });
};
byId("logout").onclick = () => perform(async () => { await ClinicAccounts.logout(); selectedToken = ""; });
byId("lookupForm").onsubmit = e => { e.preventDefault(); selectedToken = byId("token").value; renderLookup(); };
window.addEventListener("storage",refresh);
window.addEventListener("clinic_queue_updated",render);
refresh();
window.addEventListener("clinic_language_changed",render);
