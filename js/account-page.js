const byId = id => document.getElementById(id);
const msg = key => ClinicLanguage.get(key);
let member = null;
let selectedToken = "";
let notice = "";
let bookedToken = "";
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
      link.href = "index.html?tab=reception";
      link.textContent = msg("openDesk");
      const state = QueueService.getQueueState();
      const summary = document.createElement("p");
      summary.textContent = msg("serving") + " #" + state.current_token + " · " + msg("waitingCount") + " " + state.total_waiting;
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
      actions.append(detail,button("book",async () => {
        bookedToken = await ClinicBooking.reserve();
        selectedToken = bookedToken;
        byId("token").value = bookedToken;
        notice = "booked";
      }));
    }
  }
  renderLookup();
}
async function refresh() {
  try { member = await ClinicAccounts.current(); }
  catch { member = null; notice = "failure"; }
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
