import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Settings,
  Sun,
  Moon,
  Monitor,
  UserRound,
  ShieldCheck,
  ChevronRight,
  Palette,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Globe,
  Lock,
} from "lucide-react";

import { changePassword } from "../../services/authService";
import { updateAccountPrivacy } from "../../services/userService";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

function SettingsPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeSection, setActiveSection] = useState("appearance");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const [changingPrivacy, setChangingPrivacy] = useState(false);
  const [privacyError, setPrivacyError] = useState("");
  const [privacySuccess, setPrivacySuccess] = useState("");

  const sections = [
    {
      id: "appearance",
      label: "Appearance",
      description: "Customize how Connectly looks.",
      icon: Palette,
    },
    {
      id: "account",
      label: "Account",
      description: "Manage your personal information.",
      icon: UserRound,
    },
    {
      id: "security",
      label: "Security",
      description: "Manage your account security.",
      icon: ShieldCheck,
    },
  ];

  const displayName = user?.fullName || user?.username || "Connectly User";
  const isPrivate = Boolean(user?.isPrivate);

  const handlePrivacyChange = async () => {
    if (changingPrivacy) return;

    const nextPrivacy = !isPrivate;

    const confirmed = window.confirm(
      nextPrivacy
        ? "Make your account private? New followers will need your approval."
        : "Make your account public? Anyone will be able to follow you.",
    );

    if (!confirmed) return;

    setPrivacyError("");
    setPrivacySuccess("");

    try {
      setChangingPrivacy(true);

      await updateAccountPrivacy(nextPrivacy);

      await refreshUser();

      setPrivacySuccess(
        nextPrivacy
          ? "Your account is now private."
          : "Your account is now public.",
      );
    } catch (error) {
      setPrivacyError(
        error.message || "Unable to update your account privacy.",
      );
    } finally {
      setChangingPrivacy(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    try {
      setChangingPassword(true);

      const response = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (response.success) {
        setPasswordSuccess("Your password has been changed successfully!");

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (error) {
      setPasswordError(error.message || "Unable to change your password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const renderSectionContent = () => {
    if (activeSection === "appearance") {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Appearance
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Choose your preferred Connectly theme.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                if (theme !== "light") toggleTheme();
              }}
              className={`rounded-2xl border p-5 text-left transition-all ${
                theme === "light"
                  ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/10 dark:bg-blue-500/10"
                  : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                  <Sun size={22} />
                </div>

                {theme === "light" && (
                  <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                    Active
                  </span>
                )}
              </div>

              <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
                Light Mode
              </h3>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                A clean and bright experience.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                if (theme !== "dark") toggleTheme();
              }}
              className={`rounded-2xl border p-5 text-left transition-all ${
                theme === "dark"
                  ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/10 dark:bg-blue-500/10"
                  : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  <Moon size={22} />
                </div>

                {theme === "dark" && (
                  <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                    Active
                  </span>
                )}
              </div>

              <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
                Dark Mode
              </h3>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                A comfortable experience in low light.
              </p>
            </button>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
            <Monitor
              size={19}
              className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
            />

            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                Theme preference saved automatically
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Your selected appearance is stored in this browser and applied
                whenever you revisit Connectly.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (activeSection === "account") {
      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Account Information
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage your personal information and account privacy.
            </p>
          </div>

          {[
            { label: "Full Name", value: user?.fullName },
            {
              label: "Username",
              value: user?.username ? `@${user.username}` : "",
            },
            { label: "Email Address", value: user?.email },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            >
              <p className="text-xs font-semibold text-slate-400">
                {item.label}
              </p>
              <p className="mt-1 break-all text-sm font-bold text-slate-900 dark:text-white">
                {item.value || "Not available"}
              </p>
            </div>
          ))}

          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="flex w-full items-center justify-between rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Edit Profile
            <ChevronRight size={18} />
          </button>

          <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
            <div className="mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Account Privacy
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Choose who can follow you on Connectly.
              </p>
            </div>

            {privacyError && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-red-500"
                />
                <p className="text-sm text-red-600 dark:text-red-400">
                  {privacyError}
                </p>
              </div>
            )}

            {privacySuccess && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 dark:border-green-900/50 dark:bg-green-950/20">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-green-600"
                />
                <p className="text-sm text-green-700 dark:text-green-400">
                  {privacySuccess}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    isPrivate
                      ? "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                      : "bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
                  }`}
                >
                  {isPrivate ? <Lock size={21} /> : <Globe size={21} />}
                </div>

                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {isPrivate ? "Private Account" : "Public Account"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {isPrivate
                      ? "Only approved followers should be able to access your private content."
                      : "Anyone can follow you without sending a follow request."}
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                      isPrivate
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                        : "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                    }`}
                  >
                    {isPrivate ? "Private" : "Public"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePrivacyChange}
                disabled={changingPrivacy}
                className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  isPrivate
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
                }`}
              >
                {changingPrivacy ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Saving...
                  </>
                ) : isPrivate ? (
                  <>
                    <Globe size={17} />
                    Make Public
                  </>
                ) : (
                  <>
                    <Lock size={17} />
                    Make Private
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeSection === "security") {
      const passwordFields = [
        {
          label: "Current Password",
          value: currentPassword,
          setter: setCurrentPassword,
          visible: showCurrentPassword,
          toggle: setShowCurrentPassword,
          placeholder: "Enter your current password",
          autoComplete: "current-password",
        },
        {
          label: "New Password",
          value: newPassword,
          setter: setNewPassword,
          visible: showNewPassword,
          toggle: setShowNewPassword,
          placeholder: "Enter your new password",
          autoComplete: "new-password",
        },
        {
          label: "Confirm New Password",
          value: confirmPassword,
          setter: setConfirmPassword,
          visible: showConfirmPassword,
          toggle: setShowConfirmPassword,
          placeholder: "Confirm your new password",
          autoComplete: "new-password",
        },
      ];

      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Password & Security
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Keep your Connectly account secure by updating your password.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4 dark:bg-blue-500/10">
            <LockKeyhole
              size={20}
              className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
            />

            <div>
              <p className="text-sm font-bold text-blue-800 dark:text-blue-300">
                Password protection
              </p>

              <p className="mt-1 text-xs leading-relaxed text-blue-700 dark:text-blue-400">
                Choose a strong password containing at least 8 characters. Never
                share your password with anyone.
              </p>
            </div>
          </div>

          {passwordError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
              <p className="text-sm text-red-600 dark:text-red-400">
                {passwordError}
              </p>
            </div>
          )}

          {passwordSuccess && (
            <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 dark:border-green-900/50 dark:bg-green-950/20">
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0 text-green-600 dark:text-green-400"
              />
              <p className="text-sm text-green-700 dark:text-green-400">
                {passwordSuccess}
              </p>
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-5">
            {passwordFields.map((field) => (
              <div key={field.label}>
                <label className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-300">
                  {field.label}
                </label>

                <div className="relative">
                  <input
                    type={field.visible ? "text" : "password"}
                    value={field.value}
                    onChange={(event) => {
                      field.setter(event.target.value);
                      setPasswordError("");
                      setPasswordSuccess("");
                    }}
                    placeholder={field.placeholder}
                    autoComplete={field.autoComplete}
                    disabled={changingPassword}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />

                  <button
                    type="button"
                    onClick={() => field.toggle(!field.visible)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600 dark:hover:text-blue-400"
                    aria-label={
                      field.visible ? "Hide password" : "Show password"
                    }
                  >
                    {field.visible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            ))}

            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <button
                type="submit"
                disabled={changingPassword}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {changingPassword ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  <>
                    <LockKeyhole size={17} />
                    Change Password
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/20">
            <Settings size={27} />
          </div>

          <div>
            <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.15em] text-blue-600 dark:text-blue-400">
              PERSONALIZE YOUR EXPERIENCE
            </p>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Settings
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage your account and preferences, {displayName}.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <p className="px-3 pb-3 pt-2 text-[11px] font-extrabold uppercase tracking-[0.15em] text-slate-400">
            Preferences
          </p>

          <nav className="space-y-1">
            {sections.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon size={19} />

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{section.label}</p>
                    <p
                      className={`mt-0.5 text-[10px] ${
                        isActive
                          ? "text-blue-100"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {section.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          {renderSectionContent()}
        </section>
      </div>
    </div>
  );
}

export default SettingsPage;
