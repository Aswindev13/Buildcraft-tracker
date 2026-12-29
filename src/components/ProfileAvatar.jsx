import { useEffect, useState } from "react";

export const PROFILE_AVATARS = [
  { id: "emerald-lime", name: "Emerald Lime", tag: "Signature", src: "/profile-avatar-a.svg?v=a-lux" },
  { id: "royal-gold", name: "Royal Gold", tag: "Luxury", src: "/avatars/a-royal-gold.svg?v=1" },
  { id: "cyber-cyan", name: "Cyber Cyan", tag: "Modern", src: "/avatars/a-cyber-cyan.svg?v=1" },
  { id: "sunset-coral", name: "Sunset Coral", tag: "Warm", src: "/avatars/a-sunset-coral.svg?v=1" },
  { id: "silver-mono", name: "Silver Mono", tag: "Minimal", src: "/avatars/a-silver-mono.svg?v=1" },
  { id: "violet-luxe", name: "Violet Luxe", tag: "Aurora", src: "/avatars/a-violet-luxe.svg?v=1" },
  { id: "crimson-ember", name: "Crimson Ember", tag: "Bold", src: "/avatars/a-crimson-ember.svg?v=1" },
  { id: "rose-quartz", name: "Rose Quartz", tag: "Elegant", src: "/avatars/a-rose-quartz.svg?v=1" },
  { id: "ocean-teal", name: "Ocean Teal", tag: "Fresh", src: "/avatars/a-ocean-teal.svg?v=1" },
  { id: "amber-bronze", name: "Amber Bronze", tag: "Industrial", src: "/avatars/a-amber-bronze.svg?v=1" },
  { id: "arctic-ice", name: "Arctic Ice", tag: "Clean", src: "/avatars/a-arctic-ice.svg?v=1" },
  { id: "neon-prism", name: "Neon Prism", tag: "Vibrant", src: "/avatars/a-neon-prism.svg?v=1" },
];

export function resolveAvatarSrc(avatarId, customImage) {
  if (avatarId === "custom" && customImage) return customImage;
  return PROFILE_AVATARS.find((item) => item.id === avatarId)?.src ?? PROFILE_AVATARS[0].src;
}

export default function ProfileAvatar({ avatarId = "emerald-lime", customImage = "", small = false, label = "Aswin M" }) {
  const src = resolveAvatarSrc(avatarId, customImage);
  return (
    <span className={small ? "avatar avatar-small profile-avatar" : "avatar profile-avatar"} aria-label={label}>
      <img src={src} alt="" className="profile-avatar-img" />
      <i className="profile-avatar-status" aria-hidden="true" />
    </span>
  );
}

export function ProfileAvatarPicker({
  isOpen,
  avatarId,
  customImage,
  profileName = "Aswin M",
  profileRole = "Project manager",
  onSelectAvatar,
  onSaveProfile,
  onUploadCustom,
  onClearCustom,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onLogout,
  onClose,
}) {
  const [nameDraft, setNameDraft] = useState(profileName);
  const [roleDraft, setRoleDraft] = useState(profileRole);
  const [nameError, setNameError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [backupMessage, setBackupMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      setNameDraft(profileName);
      setRoleDraft(profileRole);
      setNameError("");
      setUploadError("");
      setBackupMessage("");
    }
  }, [isOpen, profileName, profileRole]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeSrc = resolveAvatarSrc(avatarId, customImage);
  const activePreset = avatarId === "custom" && customImage
    ? { name: "Custom photo", tag: "Uploaded" }
    : PROFILE_AVATARS.find((item) => item.id === avatarId) ?? PROFILE_AVATARS[0];

  const previewName = nameDraft.trim() || "Your name";
  const previewRole = roleDraft.trim() || "Project manager";

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setUploadError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose a valid image file.");
      return;
    }
    if (file.size > 1_500_000) {
      setUploadError("Please choose an image smaller than 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onUploadCustom?.(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  };

  const handleSave = (event) => {
    event?.preventDefault();
    const cleanedName = nameDraft.trim();
    if (!cleanedName) {
      setNameError("Please enter a display name.");
      return;
    }
    const cleanedRole = roleDraft.trim() || "Project manager";
    onSaveProfile?.({ name: cleanedName, role: cleanedRole });
    onClose?.();
  };

  return (
    <div className="avatar-picker-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
      <section className="avatar-picker-modal" role="dialog" aria-modal="true" aria-labelledby="avatar-picker-title">
        <header className="avatar-picker-heading">
          <div>
            <span className="section-kicker">PROFILE STUDIO · {PROFILE_AVATARS.length} ICONS</span>
            <h2 id="avatar-picker-title">Edit profile &amp; A icon</h2>
          </div>
          <button type="button" className="project-modal-close" onClick={onClose} aria-label="Close profile studio">×</button>
        </header>

        <form onSubmit={handleSave} className="avatar-picker-form">
          <div className="avatar-picker-preview">
            <div className="avatar-picker-hero">
              <img src={activeSrc} alt="Selected profile avatar preview" />
              <i className="profile-avatar-status" aria-hidden="true" />
            </div>
            <div className="avatar-picker-preview-copy">
              <strong>{previewName}</strong>
              <small>{previewRole} · {activePreset.name}</small>
              <span className="avatar-active-pill">{activePreset.tag}</span>
            </div>
          </div>

          <div className="profile-edit-fields">
            <label htmlFor="profile-name-input">
              <span>Display name</span>
              <input
                id="profile-name-input"
                type="text"
                maxLength={40}
                placeholder="Enter your name"
                value={nameDraft}
                onChange={(event) => {
                  setNameDraft(event.target.value);
                  if (nameError) setNameError("");
                }}
              />
              {nameError && <small className="profile-field-error">{nameError}</small>}
            </label>
            <label htmlFor="profile-role-input">
              <span>Role / title</span>
              <input
                id="profile-role-input"
                type="text"
                maxLength={32}
                placeholder="e.g. Project manager"
                value={roleDraft}
                onChange={(event) => setRoleDraft(event.target.value)}
              />
            </label>
          </div>

          <div className="avatar-section-label">
            <span className="section-kicker">CHOOSE AN A ICON STYLE</span>
            <small>{PROFILE_AVATARS.length} presets</small>
          </div>

          <div className="avatar-preset-grid" role="radiogroup" aria-label="Profile icon styles">
            {PROFILE_AVATARS.map((preset) => {
              const selected = avatarId === preset.id;
              return (
                <button
                  type="button"
                  key={preset.id}
                  role="radio"
                  aria-checked={selected}
                  className={`avatar-preset-card ${selected ? "active" : ""}`}
                  onClick={() => onSelectAvatar?.(preset.id)}
                >
                  <span className="avatar-preset-frame">
                    <img src={preset.src} alt={`${preset.name} A icon`} />
                    {selected && <i className="avatar-preset-check" aria-hidden="true">✓</i>}
                  </span>
                  <strong>{preset.name}</strong>
                  <small>{preset.tag}</small>
                </button>
              );
            })}
          </div>

          <div className="avatar-upload-bar">
            <div>
              <strong>Or upload your own</strong>
              <small>PNG, JPG, WebP, or SVG · max 1.5 MB</small>
              {uploadError && <p className="project-image-error">{uploadError}</p>}
            </div>
            <div className="avatar-upload-actions">
              {customImage && (
                <button type="button" className="quiet-danger" onClick={onClearCustom}>Remove photo</button>
              )}
              <label className="secondary-action" htmlFor="profile-avatar-upload">
                {customImage ? "Change photo" : "Upload image"}
              </label>
              <input id="profile-avatar-upload" className="sr-only" type="file" accept="image/*" onChange={handleFileChange} />
            </div>
          </div>

          <div className="avatar-backup-bar">
            <div className="avatar-backup-copy">
              <strong>Workspace data &amp; session</strong>
              <small>Backup, restore local JSON data, or sign out safely.</small>
              {backupMessage && <small className="avatar-backup-status">{backupMessage}</small>}
            </div>
            <div className="avatar-backup-actions">
              <button
                type="button"
                className="secondary-action"
                onClick={() => {
                  onExportBackup?.();
                  setBackupMessage("Backup JSON downloaded.");
                }}
              >
                Export backup
              </button>
              <label className="secondary-action" htmlFor="workspace-backup-import">Import</label>
              <input
                id="workspace-backup-import"
                className="sr-only"
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const ok = onImportBackup?.(String(reader.result ?? ""));
                    setBackupMessage(ok ? "Workspace restored!" : "Invalid backup file.");
                  };
                  reader.readAsText(file);
                  event.target.value = "";
                }}
              />
              <button
                type="button"
                className="quiet-danger"
                onClick={() => {
                  if (window.confirm("Reset all workspace data back to defaults?")) {
                    onResetDemo?.();
                    onClose?.();
                  }
                }}
              >
                Reset
              </button>
            </div>
          </div>

          <div className="avatar-picker-footer">
            <button
              type="button"
              className="quiet-danger avatar-signout-btn"
              onClick={() => {
                onClose?.();
                onLogout?.();
              }}
            >
              Sign out
            </button>
            <div className="avatar-footer-right">
              <button type="button" className="secondary-action" onClick={onClose}>Cancel</button>
              <button type="submit" className="primary-action">Save profile</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
