"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Shield, UserCheck, HelpCircle, CheckCircle2 } from "lucide-react";
import { PublicNavbar } from "../../components/BrandMark";

export default function LoginPage() {
  const router = useRouter();
  const [roleSwitch, setRoleSwitch] = useState("member"); // 'member' | 'coordinator'
  const [memberTab, setMemberTab] = useState("signin"); // 'signin' | 'setup' | 'forgot' | 'reset'

  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [forgotNote, setForgotNote] = useState("");

  const [coordEmail, setCoordEmail] = useState("");
  const [coordPassword, setCoordPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleMemberSignIn = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "member", enrollment_no: enrollmentNo, pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in failed.");
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPin = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/setup-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollment_no: enrollmentNo, pin, confirm_pin: confirmPin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not set PIN.");
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPin = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollment_no: enrollmentNo, note: forgotNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed.");
      setSuccess(data.message);
      setForgotNote("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteReset = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/complete-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enrollment_no: enrollmentNo,
          reset_code: resetCode,
          new_pin: pin,
          confirm_pin: confirmPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed.");
      setSuccess(data.message);
      setResetCode("");
      setPin("");
      setConfirmPin("");
      setMemberTab("signin");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCoordinatorSignIn = async (e) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "coordinator", email: coordEmail, password: coordPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Coordinator login failed.");
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md card overflow-hidden">
          {/* Role Switcher */}
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => {
                setRoleSwitch("member");
                resetMessages();
              }}
              className={`py-3 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border-b-2 transition ${
                roleSwitch === "member"
                  ? "border-ibs-navy text-ibs-navy bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <UserCheck className="h-4 w-4" />
              Student / DAP Head
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleSwitch("coordinator");
                resetMessages();
              }}
              className={`py-3 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border-b-2 transition ${
                roleSwitch === "coordinator"
                  ? "border-ibs-navy text-ibs-navy bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Shield className="h-4 w-4" />
              Coordinator
            </button>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 leading-relaxed">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2 leading-relaxed">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {roleSwitch === "coordinator" ? (
              <form onSubmit={handleCoordinatorSignIn} className="space-y-4">
                <div>
                  <h1 className="text-lg font-bold text-ibs-navy">Coordinator Sign In</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Use the Coordinator email &amp; password set in Vercel environment variables.
                  </p>
                </div>
                <div>
                  <label className="label-text">Coordinator Email</label>
                  <input
                    type="email"
                    className="input-field"
                    required
                    value={coordEmail}
                    onChange={(e) => setCoordEmail(e.target.value)}
                    placeholder="coordinator@ibsindia.org"
                  />
                </div>
                <div>
                  <label className="label-text">Password</label>
                  <input
                    type="password"
                    className="input-field"
                    required
                    value={coordPassword}
                    onChange={(e) => setCoordPassword(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? "Signing in..." : "Enter Coordinator Console"}
                </button>
              </form>
            ) : (
              <div>
                {/* Sub-tabs */}
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 mb-5 text-[11px] font-semibold">
                  {[
                    { id: "signin", label: "Sign In" },
                    { id: "setup", label: "First-Time Set PIN" },
                    { id: "forgot", label: "Forgot PIN?" },
                    { id: "reset", label: "Enter Reset Code" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setMemberTab(t.id);
                        resetMessages();
                      }}
                      className={`rounded-md px-2 py-1.5 transition ${
                        memberTab === t.id
                          ? "bg-white text-ibs-navy shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {memberTab === "signin" && (
                  <form onSubmit={handleMemberSignIn} className="space-y-4">
                    <div>
                      <h1 className="text-lg font-bold text-ibs-navy">DAP Team Sign In</h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Enter your enrollment number and personal 4–6 digit PIN.
                      </p>
                    </div>
                    <div>
                      <label className="label-text">Enrollment Number</label>
                      <input
                        className="input-field uppercase font-mono"
                        required
                        placeholder="e.g., 25BSP1234"
                        value={enrollmentNo}
                        onChange={(e) => setEnrollmentNo(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-text">4–6 Digit PIN</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        className="input-field tracking-widest font-mono"
                        required
                        placeholder="••••"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                      />
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full">
                      {loading ? "Checking PIN..." : "Sign In"}
                    </button>
                  </form>
                )}

                {memberTab === "setup" && (
                  <form onSubmit={handleSetupPin} className="space-y-4">
                    <div>
                      <h1 className="text-lg font-bold text-ibs-navy">First-Time PIN Setup</h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Only active students pre-added by the Coordinator can register a PIN.
                      </p>
                    </div>
                    <div>
                      <label className="label-text">Enrollment Number</label>
                      <input
                        className="input-field uppercase font-mono"
                        required
                        placeholder="e.g., 25BSP1234"
                        value={enrollmentNo}
                        onChange={(e) => setEnrollmentNo(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-text">Create 4–6 Digit PIN</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        className="input-field tracking-widest font-mono"
                        required
                        placeholder="Numbers only"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                      />
                    </div>
                    <div>
                      <label className="label-text">Confirm PIN</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        className="input-field tracking-widest font-mono"
                        required
                        placeholder="Re-enter PIN"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                      />
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full">
                      <KeyRound className="h-4 w-4" />
                      {loading ? "Creating PIN..." : "Create PIN & Enter Portal"}
                    </button>
                  </form>
                )}

                {memberTab === "forgot" && (
                  <form onSubmit={handleForgotPin} className="space-y-4">
                    <div>
                      <h1 className="text-lg font-bold text-ibs-navy flex items-center gap-1.5">
                        <HelpCircle className="h-4 w-4" /> Request PIN Reset
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        For security, nobody can change your PIN without Coordinator verification.
                        Submitting this sends a request — once verified on WhatsApp, the Coordinator
                        will give you a 6-digit One-Time Reset Code.
                      </p>
                    </div>
                    <div>
                      <label className="label-text">Enrollment Number</label>
                      <input
                        className="input-field uppercase font-mono"
                        required
                        placeholder="e.g., 25BSP1234"
                        value={enrollmentNo}
                        onChange={(e) => setEnrollmentNo(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-text">Short Note (Optional)</label>
                      <input
                        className="input-field"
                        placeholder="e.g., Switched phone / forgot PIN"
                        value={forgotNote}
                        onChange={(e) => setForgotNote(e.target.value)}
                      />
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full">
                      {loading ? "Sending Request..." : "Send Reset Request to Coordinator"}
                    </button>
                  </form>
                )}

                {memberTab === "reset" && (
                  <form onSubmit={handleCompleteReset} className="space-y-4">
                    <div>
                      <h1 className="text-lg font-bold text-ibs-navy">Complete PIN Reset</h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Enter the 6-digit One-Time Reset Code sent by the Coordinator (valid for 15
                        minutes, single use).
                      </p>
                    </div>
                    <div>
                      <label className="label-text">Enrollment Number</label>
                      <input
                        className="input-field uppercase font-mono"
                        required
                        placeholder="e.g., 25BSP1234"
                        value={enrollmentNo}
                        onChange={(e) => setEnrollmentNo(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-text">6-Digit One-Time Reset Code</label>
                      <input
                        inputMode="numeric"
                        maxLength={6}
                        className="input-field tracking-[0.35em] font-mono text-center text-base"
                        required
                        placeholder="000000"
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="label-text">New PIN (4–6 digits)</label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          className="input-field tracking-widest font-mono"
                          required
                          value={pin}
                          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                        />
                      </div>
                      <div>
                        <label className="label-text">Confirm New PIN</label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          className="input-field tracking-widest font-mono"
                          required
                          value={confirmPin}
                          onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                        />
                      </div>
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full">
                      {loading ? "Verifying Code..." : "Verify Code & Update PIN"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
