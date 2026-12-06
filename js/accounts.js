// Live accounts use Firebase Auth. The offline pilot keeps demo identities on this device.
const ClinicAccounts = (() => {
  const sessionKey = "clinic_patient_session";
  const staffKey = "clinic_reception_auth_session";
  const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
  async function verifier(password, salt) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:encoder.encode(salt),iterations:210000,hash:"SHA-256"},key,256));
  }
  async function signIn(role,email,password,register) {
    email = email.trim().toLowerCase();
    const fb = await FirebaseBridge.initializeFirebase();
    if (role === "staff") {
      if (register) throw Error("invalid");
      await FirebaseBridge.loginReceptionist(email,password);
      localStorage.removeItem(sessionKey);
      return;
    }
    if (fb.isLive) {
      const api = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
      const method = register ? api.createUserWithEmailAndPassword : api.signInWithEmailAndPassword;
      const {user} = await method(fb.auth,email,password);
      if ((await user.getIdTokenResult()).claims.receptionist) {
        await api.signOut(fb.auth);
        throw Error("roleError");
      }
      return;
    }
    if (email === "reception@clinic.com") throw Error("roleError");
    const key = "clinic_demo_account:" + email;
    await navigator.locks.request(key, async () => {
      let account = JSON.parse(localStorage.getItem(key));
      if (register) {
        if (account) throw Error("exists");
        const salt = crypto.randomUUID();
        account = {uid:crypto.randomUUID(),email,salt,hash:await verifier(password,salt)};
        localStorage.setItem(key,JSON.stringify(account));
      } else if (!account || account.hash !== await verifier(password,account.salt)) {
        throw Error("invalid");
      }
      localStorage.removeItem(staffKey);
      localStorage.setItem(sessionKey,JSON.stringify({uid:account.uid,email,role:"patient"}));
    });
  }
  async function current() {
    const fb = await FirebaseBridge.initializeFirebase();
    if (!fb.isLive) {
      const staff = JSON.parse(localStorage.getItem(staffKey));
      return staff ? {...staff,role:"staff"} : JSON.parse(localStorage.getItem(sessionKey));
    }
    await fb.auth.authStateReady();
    const user = fb.auth.currentUser;
    if (!user) return null;
    return {uid:user.uid,email:user.email,guest:user.isAnonymous,role:(await user.getIdTokenResult()).claims.receptionist ? "staff":"patient"};
  }
  async function logout() {
    await FirebaseBridge.logoutReceptionist();
    localStorage.removeItem(sessionKey);
  }
  async function guest() {
    const existing = await current();
    if (existing) return existing;
    const fb = await FirebaseBridge.initializeFirebase();
    if (fb.isLive) {
      const {signInAnonymously} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
      await signInAnonymously(fb.auth);
    } else {
      const uid = localStorage.getItem("clinic_guest_id") || crypto.randomUUID();
      localStorage.setItem("clinic_guest_id",uid);
      localStorage.setItem(sessionKey,JSON.stringify({uid,role:"patient",guest:true}));
    }
    return current();
  }
  return {signIn,current,logout,guest};
})();
