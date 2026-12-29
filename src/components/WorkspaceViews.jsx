import { Suspense, lazy, useEffect, useRef, useState } from "react";
import whatsappMediaIndex from "../data/whatsappMedia.json";
import projectMediaIndex from "../data/projectMedia.json";

const RoomVisualizer3D = lazy(() => import("./RoomVisualizer3D.jsx"));

export const CEILING_TYPES = ["POP False Ceiling", "Tray Ceiling", "Cove Ceiling", "Gypsum Board", "Wooden Grid"];
export const LIGHTING_TYPES = ["Indirect LED Strip Lights", "Recessed COB Spotlights", "Panel Lights", "Chandeliers / Pendant Lights", "Profile Lights"];
export const INSTALLATION_STAGES = ["Planning", "Framing", "Boarding", "Putty/Paint", "Wiring", "Light Installation", "Completed"];
export const TASK_STATUSES = ["Pending", "In Progress", "Completed"];
export const TEAM_ROLES = ["Site Engineer", "POP Contractor", "Electrician", "Supervisor"];

const finishOptions = ["Smooth matte", "Satin white", "Woodgrain", "Concrete texture"];
const colorModes = ["Warm white", "Cool white", "RGB"];

function formatINR(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(num);
}

const WALL_COLORS = [
  { id: "ivory", name: "Warm Ivory", hex: "#b8b19c" },
  { id: "sage", name: "Sage Mist", hex: "#8e9e8f" },
  { id: "sand", name: "Sand Beige", hex: "#ab9a82" },
  { id: "concrete", name: "Concrete Grey", hex: "#8f928e" },
  { id: "slate", name: "Charcoal Matte", hex: "#5a6360" },
  { id: "terracotta", name: "Soft Terracotta", hex: "#a87e6d" },
];

const EXPENSE_CATEGORIES = ["Labor", "Ceiling", "Electrical", "Finishes", "Transport", "Other"];

function estimateCeilingMaterials(areaSqft, wastagePct = 8, ceilingType = "POP False Ceiling") {
  const area = Math.max(0, Number(areaSqft) || 0);
  const mult = 1 + Math.max(0, Number(wastagePct) || 0) / 100;
  const isWood = String(ceilingType).toLowerCase().includes("wood");
  const hasCove = /cove|tray|pop/i.test(String(ceilingType));
  const gypsumSheets = Math.ceil((area / 24) * mult);
  const giChannels = Math.ceil(area * 0.42 * mult);
  const popBags = Math.ceil(area * 0.055 * mult);
  const ledRolls = hasCove ? Math.max(1, Math.ceil((Math.sqrt(area) * 4) / 16)) : 0;
  const woodBattens = isWood ? Math.ceil(area * 0.55 * mult) : 0;
  const estCost = (gypsumSheets * 420) + (giChannels * 340) + (popBags * 350) + (ledRolls * 850) + (woodBattens * 280) + Math.round(area * 65);
  return { area, gypsumSheets, giChannels, popBags, ledRolls, woodBattens, estCost };
}

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDate(dateString) {
  if (!dateString) return "No date";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${dateString}T12:00:00`));
}

function SummaryCard({ label, value, detail, tone = "mint" }) {
  return (
    <article className="kpi-card">
      <div className="kpi-top"><span>{label}</span><span className={`kpi-icon ${tone}-icon`}>↗</span></div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot"><span>{detail}</span></div>
    </article>
  );
}

function SectionHeading({ kicker, title, detail, action }) {
  return (
    <div className="panel-heading workspace-panel-heading">
      <div><span className="section-kicker">{kicker}</span><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
      {action}
    </div>
  );
}

const overviewBuildingPhotos = [
  { id: "exterior", title: "Exterior progress", src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=82" },
  { id: "structure", title: "Structure update", src: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=82" },
  { id: "interior", title: "Interior work", src: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=600&q=82" },
];

export function OverviewView({ projects, activeProject, tasks = [], materials = [], ceilingItems = [], team = [], onTaskStatusChange, onSelectProject, onNavigate }) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [failedPhotos, setFailedPhotos] = useState([]);

  const activeProjectTasks = tasks.filter((task) => task.projectId === activeProject?.id);
  const activeProjectCeilings = ceilingItems.filter((item) => item.projectId === activeProject?.id);
  const activeProjectMaterials = materials.filter((material) => material.projectId === activeProject?.id);

  const stageIndex = (stage) => Math.max(0, INSTALLATION_STAGES.indexOf(stage));
  const ceilingProgress = activeProjectCeilings.length
    ? Math.round(activeProjectCeilings.reduce((total, item) => total + stageIndex(item.stage), 0) / activeProjectCeilings.length / (INSTALLATION_STAGES.length - 1) * 100)
    : 0;
  const activeLowStock = activeProjectMaterials.filter((material) => Number(material.quantity ?? 0) <= Number(material.lowStockAt ?? 0)).length;
  const workspaceLowStock = materials.filter((material) => Number(material.quantity ?? 0) <= Number(material.lowStockAt ?? 0)).length;
  const activeProjectsCount = projects.filter((project) => project.progress < 100).length;
  const completedProjectsCount = projects.length - activeProjectsCount;
  const availableTeam = team.filter((member) => member.available).length;
  const ceilingsInProgress = activeProjectCeilings.filter((item) => item.stage !== "Completed").length;

  const today = new Date().toISOString().slice(0, 10);
  const openTasks = activeProjectTasks
    .filter((task) => task.status !== "Completed")
    .sort((first, second) => String(first.date ?? "").localeCompare(String(second.date ?? "")));
  const overdueCount = openTasks.filter((task) => Boolean(task.date) && task.date < today).length;
  const upcomingTasks = openTasks.slice(0, 5);

  const galleryPhotos = activeProject?.imageUrl
    ? [{ id: "project-cover", title: `${activeProject.name} cover`, src: activeProject.imageUrl }, ...overviewBuildingPhotos.slice(0, 2)]
    : overviewBuildingPhotos;

  useEffect(() => {
    if (!selectedPhoto) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelectedPhoto(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedPhoto]);

  const openPhoto = (photo) => {
    if (failedPhotos.includes(photo.id)) return;
    setPhotoZoom(1);
    setSelectedPhoto(photo);
  };

  const markPhotoFailed = (photoId) => {
    setFailedPhotos((current) => current.includes(photoId) ? current : [...current, photoId]);
  };

  const progressTone = activeProject?.progress === 100 ? "Completed" : activeProject?.progress > 0 ? "In progress" : "Not started";
  const progressClass = activeProject?.progress === 100 ? "completed" : activeProject?.progress > 0 ? "current" : "in-progress";

  return (
    <>
      <section className="kpi-grid" aria-label="Project summary">
        <SummaryCard
          label="ACTIVE PROJECTS"
          value={activeProjectsCount}
          detail={`${projects.length} total · ${completedProjectsCount} completed`}
        />
        <SummaryCard
          label="CEILING PROGRESS"
          value={`${ceilingProgress}%`}
          detail={`${activeProjectCeilings.length} interior section${activeProjectCeilings.length === 1 ? "" : "s"} tracked`}
          tone="amber"
        />
        <SummaryCard
          label="LOW-STOCK MATERIALS"
          value={activeLowStock}
          detail={activeLowStock === workspaceLowStock ? "At or below reorder level" : `${workspaceLowStock} across workspace`}
          tone="coral"
        />
        <SummaryCard
          label="OPEN MILESTONES"
          value={openTasks.length}
          detail={overdueCount > 0 ? `${overdueCount} overdue for this project` : "All open tasks on schedule"}
          tone="blue"
        />
      </section>

      <section className="workspace-grid">
        <div className="panel workspace-panel overview-snapshot-panel">
          <SectionHeading
            kicker="PROJECT SNAPSHOT"
            title={activeProject?.name ?? "No project selected"}
            detail={activeProject ? `${activeProject.code} · ${activeProject.city}` : "Add a project to get started."}
            action={onNavigate && (
              <button type="button" className="overview-section-link" onClick={() => onNavigate("Projects")}>
                View projects <span aria-hidden="true">→</span>
              </button>
            )}
          />

          {activeProject && (
            <div className="overview-building-gallery" aria-label="Building photos">
              {galleryPhotos.map((photo) => {
                const failed = failedPhotos.includes(photo.id);
                return (
                  <button
                    type="button"
                    className={`overview-building-photo ${failed ? "is-unavailable" : ""}`}
                    key={photo.id}
                    onClick={() => openPhoto(photo)}
                    disabled={failed}
                    aria-label={failed ? `${photo.title} unavailable` : `Open ${photo.title}`}
                  >
                    {failed ? (
                      <span className="overview-photo-fallback">Photo unavailable</span>
                    ) : (
                      <img src={photo.src} alt={photo.title} loading="lazy" onError={() => markPhotoFailed(photo.id)} />
                    )}
                    <span className="overview-photo-caption">{photo.title}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeProject && (
            <div className="overview-project-progress">
              <div className="overview-progress-meta">
                <div>
                  <span>Project completion</span>
                  <span className={`project-state ${progressClass}`}>{progressTone}</span>
                </div>
                <strong>{activeProject.progress}%</strong>
              </div>
              <div className="module-track"><span className={activeProject.progress === 100 ? "mint" : "lime"} style={{ width: `${activeProject.progress}%` }} /></div>
            </div>
          )}

          <div className="overview-task-list">
            <div className="overview-list-heading">
              <div>
                <strong>Upcoming &amp; open milestones</strong>
                <span className="overview-open-pill">{openTasks.length} open</span>
              </div>
              {onNavigate && (
                <button type="button" className="overview-section-link" onClick={() => onNavigate("Schedule")}>
                  Open schedule <span aria-hidden="true">→</span>
                </button>
              )}
            </div>

            {upcomingTasks.length ? upcomingTasks.map((task) => {
              const isOverdue = Boolean(task.date) && task.date < today;
              const statusKey = task.status.toLowerCase().replaceAll(" ", "-");
              return (
                <article className={`overview-task-row ${isOverdue ? "is-overdue" : ""}`} key={task.id}>
                  <i className={`task-status-dot ${statusKey}`} aria-hidden="true" />
                  <div className="overview-task-copy">
                    <strong>{task.title}</strong>
                    <div className="overview-task-meta">
                      <small>{formatDate(task.date)}</small>
                      {task.zone && <span className="zone-tag">{task.zone}</span>}
                      {task.priority && <span className={`priority-tag ${task.priority.toLowerCase()}`}>{task.priority}</span>}
                      {isOverdue && <span className="dependency-warning">Overdue</span>}
                    </div>
                  </div>
                  <select className="overview-task-select" aria-label={`${task.title} status`} value={task.status} onChange={(event) => onTaskStatusChange(task.id, event.target.value)}>
                    {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </article>
              );
            }) : (
              <div className="empty-state overview-empty-state">
                <p>No open milestones for this project yet.</p>
                {onNavigate && (
                  <button type="button" className="secondary-action" onClick={() => onNavigate("Schedule")}>
                    Add task in Schedule
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="panel workspace-panel overview-health-panel">
          <SectionHeading kicker="QUICK STATUS" title="Workspace health" detail="A quick look at items that may need attention." />

          <div className="health-list">
            <button type="button" className="health-item" onClick={() => onNavigate?.("Materials")}>
              <span className={`health-mark ${activeLowStock > 0 ? "health-warn" : "health-good"}`}>{activeLowStock > 0 ? "!" : "✓"}</span>
              <span className="health-copy">
                <strong>{activeLowStock > 0 ? `${activeLowStock} material${activeLowStock === 1 ? "" : "s"} to reorder` : "Inventory levels healthy"}</strong>
                <small>{activeProjectMaterials.length ? `Review ${activeProject?.name ?? "project"} inventory` : "No materials assigned to this project"}</small>
              </span>
              <span className="health-chevron" aria-hidden="true">→</span>
            </button>

            <button type="button" className="health-item" onClick={() => onNavigate?.("Schedule")}>
              <span className={`health-mark ${overdueCount > 0 ? "health-danger" : "health-good"}`}>{overdueCount > 0 ? "!" : "✓"}</span>
              <span className="health-copy">
                <strong>{overdueCount > 0 ? `${overdueCount} overdue milestone${overdueCount === 1 ? "" : "s"}` : "Schedule on track"}</strong>
                <small>{openTasks.length} open task{openTasks.length === 1 ? "" : "s"} in {activeProject?.name ?? "project"}</small>
              </span>
              <span className="health-chevron" aria-hidden="true">→</span>
            </button>

            <button type="button" className="health-item" onClick={() => onNavigate?.("Ceilings")}>
              <span className="health-mark health-info">↗</span>
              <span className="health-copy">
                <strong>{ceilingsInProgress} ceiling item{ceilingsInProgress === 1 ? "" : "s"} in progress</strong>
                <small>{activeProjectCeilings.length} tracked · {ceilingProgress}% average stage</small>
              </span>
              <span className="health-chevron" aria-hidden="true">→</span>
            </button>

            <button type="button" className="health-item" onClick={() => onNavigate?.("Team")}>
              <span className="health-mark health-good">●</span>
              <span className="health-copy">
                <strong>{availableTeam} of {team.length} team members available</strong>
                <small>Site engineers, contractors &amp; electricians</small>
              </span>
              <span className="health-chevron" aria-hidden="true">→</span>
            </button>
          </div>

          <div className="health-project-list">
            <span className="section-kicker">PROJECTS BY PROGRESS</span>
            <div className="health-project-rows">
              {projects.map((project) => {
                const isActive = project.id === activeProject?.id;
                return (
                  <button
                    type="button"
                    className={`health-project-row ${isActive ? "active" : ""}`}
                    key={project.id}
                    onClick={() => onSelectProject?.(project.id)}
                    title={`Switch to ${project.name} (${project.progress}% complete)`}
                  >
                    <div className="health-project-label">
                      <span>{isActive && <i className="health-active-dot" aria-hidden="true" />}{project.name}</span>
                      <strong>{project.progress}%</strong>
                    </div>
                    <div className="health-project-track">
                      <span className={project.progress === 100 ? "mint" : "lime"} style={{ width: `${project.progress}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {onNavigate && (
            <div className="overview-quick-actions" aria-label="Quick workspace navigation">
              {["Schedule", "Materials", "Ceilings", "Team", "Lab"].map((tab) => (
                <button type="button" className="overview-quick-chip" key={tab} onClick={() => onNavigate(tab)}>
                  {tab}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {selectedPhoto && (
        <div className="dashboard-lightbox" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedPhoto(null); }}>
          <section className="dashboard-lightbox-dialog" role="dialog" aria-modal="true" aria-label={selectedPhoto.title}>
            <div className="dashboard-lightbox-toolbar">
              <strong>{selectedPhoto.title}</strong>
              <div>
                <button type="button" onClick={() => setPhotoZoom((zoom) => Math.max(1, zoom - 0.25))} aria-label="Zoom out">−</button>
                <button type="button" onClick={() => setPhotoZoom(1)} aria-label="Reset zoom">{Math.round(photoZoom * 100)}%</button>
                <button type="button" onClick={() => setPhotoZoom((zoom) => Math.min(3, zoom + 0.25))} aria-label="Zoom in">+</button>
                <button type="button" onClick={() => setSelectedPhoto(null)} aria-label="Close gallery">×</button>
              </div>
            </div>
            <div className="dashboard-lightbox-stage">
              <img src={selectedPhoto.src} alt={selectedPhoto.title} style={{ transform: `scale(${photoZoom})` }} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export function ProjectsView({ projects, activeProjectId, tasks = [], ceilingItems = [], onSelectProject, onProgressChange, onAddProject, onDeleteProject }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageError, setImageError] = useState("");
  const [galleryItem, setGalleryItem] = useState(null);
  const [galleryZoom, setGalleryZoom] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [mediaFilter, setMediaFilter] = useState("all");

  useEffect(() => {
    if (!isModalOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsModalOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isModalOpen]);

  useEffect(() => {
    if (!galleryItem) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setGalleryItem(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [galleryItem]);

  const closeModal = () => {
    setIsModalOpen(false);
    setName("");
    setCode("");
    setCity("");
    setImageUrl("");
    setImageError("");
  };

  const openGallery = (item) => {
    setGalleryZoom(1);
    setGalleryItem(item);
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    setImageError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("Please choose a valid image file.");
      return;
    }
    if (file.size > 1_500_000) {
      setImageError("Please choose an image smaller than 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim() || !code.trim() || !city.trim()) return;
    onAddProject({ id: createId(), name: name.trim(), code: code.trim(), city: city.trim(), progress: 0, imageUrl });
    closeModal();
  };

  const avgProgress = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + (Number(project.progress) || 0), 0) / projects.length)
    : 0;
  const completedProjects = projects.filter((project) => project.progress === 100).length;
  const activeCount = projects.length - completedProjects;
  const defaultWillowPhoto = projectMediaIndex.find((item) => !item.isVideo)?.path;
  const photoCount = projectMediaIndex.filter((item) => !item.isVideo).length;
  const videoCount = projectMediaIndex.filter((item) => item.isVideo).length;

  const visibleProjects = projects.filter((project) => {
    const haystack = `${project.name} ${project.code} ${project.city}`.toLowerCase();
    const matchesSearch = !search || haystack.includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All"
      || (statusFilter === "Completed" ? project.progress === 100 : project.progress < 100);
    return matchesSearch && matchesStatus;
  });

  const visibleMedia = projectMediaIndex.filter((item) => (
    mediaFilter === "all" ? true : mediaFilter === "video" ? item.isVideo : !item.isVideo
  ));

  return (
    <>
      <section className="panel workspace-panel projects-workspace-panel">
        <SectionHeading
          kicker="PROJECT PORTFOLIO"
          title="Projects"
          detail={`${projects.length} project${projects.length === 1 ? "" : "s"} · select one to make it the current workspace`}
          action={<button type="button" className="primary-action project-add-button" onClick={() => setIsModalOpen(true)}>Add project <span>+</span></button>}
        />

        <div className="project-summary-strip">
          <div className="project-progress-summary">
            <div className="schedule-progress-copy"><span>Average portfolio progress</span><strong>{avgProgress}%</strong></div>
            <div className="schedule-progress-track"><span style={{ width: `${avgProgress}%` }} /></div>
          </div>
          <div className="project-stat-card"><span>In progress</span><strong>{activeCount}</strong><small>{projects.length} total projects</small></div>
          <div className="project-stat-card"><span>Completed</span><strong>{completedProjects}</strong><small>100% milestones</small></div>
          <div className="project-stat-card"><span>Imported media</span><strong>{projectMediaIndex.length}</strong><small>{photoCount} photos · {videoCount} video{videoCount === 1 ? "" : "s"}</small></div>
        </div>

        <div className="project-toolbar">
          <label className="project-search">
            <span className="sr-only">Search projects</span>
            <input type="search" placeholder="Search by project name, code, or city" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <div className="view-toggle" role="group" aria-label="Filter projects by status">
            {["All", "In progress", "Completed"].map((option) => (
              <button type="button" key={option} className={statusFilter === option ? "active" : ""} onClick={() => setStatusFilter(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="project-grid">
          {visibleProjects.map((project) => {
            const coverSrc = project.imageUrl || (project.id === "willow" ? defaultWillowPhoto : "");
            const isActive = project.id === activeProjectId;
            const isDone = project.progress === 100;
            const stateClass = isDone ? "completed" : isActive ? "current" : "in-progress";
            const taskCount = tasks.filter((task) => task.projectId === project.id).length;
            const ceilingCount = ceilingItems.filter((item) => item.projectId === project.id).length;
            return (
              <article className={`project-card ${isActive ? "project-card-active" : ""}`} key={project.id}>
                {coverSrc ? (
                  <button type="button" className="project-card-image-button" onClick={() => openGallery({ title: `${project.name} photo`, imageUrl: coverSrc, type: "image" })} aria-label={`Open ${project.name} photo`}>
                    <img className="project-card-image" src={coverSrc} alt={`${project.name} project`} />
                    <span className="project-card-zoom-hint">View photo</span>
                  </button>
                ) : (
                  <div className="project-card-image project-card-image-empty" aria-label="No project photo">
                    <span className="empty-cover-monogram">{project.code.slice(0, 2).toUpperCase()}</span>
                    <small>NO COVER PHOTO</small>
                  </div>
                )}

                <div className="project-card-body">
                  <div className="project-card-top">
                    <span className="project-card-mark">{project.code.slice(0, 2).toUpperCase()}</span>
                    <span className={`project-state ${stateClass}`}>{isDone ? "Completed" : isActive ? "Current project" : "In progress"}</span>
                  </div>

                  <h3>{project.name}</h3>
                  <p className="project-card-meta">{project.code} <i /> {project.city}</p>

                  <div className="project-card-counts">
                    <span><strong>{taskCount}</strong> task{taskCount === 1 ? "" : "s"}</span>
                    <span><strong>{ceilingCount}</strong> ceiling room{ceilingCount === 1 ? "" : "s"}</span>
                  </div>

                  <div className="project-progress-heading"><span>Completion</span><strong>{project.progress}%</strong></div>
                  <input className="project-progress-input" type="range" min="0" max="100" value={project.progress} style={{ "--progress": `${project.progress}%` }} aria-label={`${project.name} completion percentage`} onChange={(event) => onProgressChange(project.id, Number(event.target.value))} />

                  <div className="project-card-actions">
                    <button type="button" className={isActive ? "secondary-action selected-action" : "secondary-action"} onClick={() => onSelectProject(project.id)}>{isActive ? "Selected" : "Make current"}</button>
                    <button type="button" className="secondary-action project-blueprint-button" onClick={() => openGallery({ title: `${project.name} blueprint`, src: "/Striker_September_2026.pdf", type: "blueprint" })}>Blueprint</button>
                    <button type="button" className="quiet-danger" disabled={projects.length <= 1} onClick={() => onDeleteProject(project.id)} aria-label={`Delete ${project.name}`}>Delete</button>
                  </div>
                </div>
              </article>
            );
          })}
          {!visibleProjects.length && <p className="empty-state">No projects match your current search or filter.</p>}
        </div>

        {activeProjectId && (
          <section className="project-media-gallery" aria-label="Imported project media">
            <header className="project-media-heading">
              <div>
                <span className="section-kicker">WHATSAPP IMPORT</span>
                <h2>Project media</h2>
                <p>{projectMediaIndex.length} photos and videos imported from the ZIP archive.</p>
              </div>
              <div className="project-media-actions">
                <div className="view-toggle" role="group" aria-label="Filter project media">
                  <button type="button" className={mediaFilter === "all" ? "active" : ""} onClick={() => setMediaFilter("all")}>All ({projectMediaIndex.length})</button>
                  <button type="button" className={mediaFilter === "photo" ? "active" : ""} onClick={() => setMediaFilter("photo")}>Photos ({photoCount})</button>
                  <button type="button" className={mediaFilter === "video" ? "active" : ""} onClick={() => setMediaFilter("video")}>Videos ({videoCount})</button>
                </div>
              </div>
            </header>
            <div className="project-media-grid">
              {visibleMedia.map((item) => (
                <button
                  type="button"
                  className={`project-media-item ${item.isVideo ? "is-video" : ""}`}
                  key={item.name}
                  onClick={() => openGallery({ title: (item.name ?? "Project media").replace(/\.(jpeg|jpg|png|mp4)$/i, ""), imageUrl: item.path, type: item.isVideo ? "video" : "image" })}
                  aria-label={`Open ${item.name}`}
                >
                  {item.isVideo ? (
                    <>
                      <video src={item.path} muted preload="metadata" aria-hidden="true" />
                      <span className="project-media-play" aria-hidden="true">▶</span>
                    </>
                  ) : (
                    <img src={item.path} alt={item.name} loading="lazy" />
                  )}
                  <span className="project-media-badge">{item.isVideo ? "VIDEO" : "PHOTO"}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </section>

      {isModalOpen && (
        <div className="project-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
          <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
            <div className="project-modal-heading">
              <div><span className="section-kicker">NEW PROJECT</span><h2 id="project-modal-title">Add project</h2></div>
              <button type="button" className="project-modal-close" onClick={closeModal} aria-label="Close add project modal">×</button>
            </div>
            <form className="project-modal-form" onSubmit={handleSubmit}>
              <div className="project-image-upload">
                {imageUrl ? <img src={imageUrl} alt="Project preview" /> : <div className="project-image-placeholder"><span>+</span><small>Cover photo</small></div>}
                <div className="project-upload-copy">
                  <strong>Project cover image</strong>
                  <small>PNG, JPG, or WebP up to 1.5 MB</small>
                  <label className="secondary-action project-upload-button" htmlFor="project-image">{imageUrl ? "Change image" : "Choose image"}</label>
                  <input id="project-image" className="sr-only" type="file" accept="image/*" onChange={handleImageChange} />
                  {imageError && <p className="project-image-error">{imageError}</p>}
                </div>
              </div>
              <div className="project-modal-fields">
                <label>Project name<input aria-label="Project name" placeholder="e.g. Banyan Courtyard" value={name} onChange={(event) => setName(event.target.value)} required /></label>
                <label>Project code<input aria-label="Project code" placeholder="e.g. BC-2026-041" value={code} onChange={(event) => setCode(event.target.value)} required /></label>
                <label>City<input aria-label="Project city" placeholder="e.g. Chennai" value={city} onChange={(event) => setCity(event.target.value)} required /></label>
              </div>
              <div className="project-modal-actions">
                <button type="button" className="secondary-action" onClick={closeModal}>Cancel</button>
                <button type="submit" className="primary-action">Create project <span>+</span></button>
              </div>
            </form>
          </section>
        </div>
      )}

      {galleryItem && (
        <div className="dashboard-lightbox" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setGalleryItem(null); }}>
          <section className="dashboard-lightbox-dialog" role="dialog" aria-modal="true" aria-label={galleryItem.title}>
            <div className="dashboard-lightbox-toolbar">
              <strong>{galleryItem.title}</strong>
              <div>
                <button type="button" onClick={() => setGalleryZoom((zoom) => Math.max(1, zoom - 0.25))} aria-label="Zoom out">−</button>
                <button type="button" onClick={() => setGalleryZoom(1)} aria-label="Reset zoom">{Math.round(galleryZoom * 100)}%</button>
                <button type="button" onClick={() => setGalleryZoom((zoom) => Math.min(3, zoom + 0.25))} aria-label="Zoom in">+</button>
                <button type="button" onClick={() => setGalleryItem(null)} aria-label="Close gallery">×</button>
              </div>
            </div>
            <div className="dashboard-lightbox-stage">
              {galleryItem.type === "blueprint"
                ? <iframe className="dashboard-lightbox-blueprint" src={galleryItem.src} title={galleryItem.title} style={{ transform: `scale(${galleryZoom})` }} />
                : galleryItem.type === "video"
                  ? <video className="dashboard-lightbox-video" src={galleryItem.imageUrl} controls autoPlay style={{ transform: `scale(${galleryZoom})` }} />
                  : <img src={galleryItem.imageUrl} alt={galleryItem.title} style={{ transform: `scale(${galleryZoom})` }} />}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export function ScheduleView({ tasks, activeProject, team = [], onAddTask, onUpdateTask, onDeleteTask, onRestoreTask }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [zone, setZone] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("Table");
  const [selectedIds, setSelectedIds] = useState([]);
  const [expandedId, setExpandedId] = useState("");
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [deletedTasks, setDeletedTasks] = useState([]);

  const projectTasks = tasks.filter((task) => task.projectId === activeProject?.id);
  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = (task) => task.status !== "Completed" && Boolean(task.date) && task.date < today;
  const pendingCount = projectTasks.filter((task) => task.status === "Pending").length;
  const progressCount = projectTasks.filter((task) => task.status === "In Progress").length;
  const completedCount = projectTasks.filter((task) => task.status === "Completed").length;
  const overdueCount = projectTasks.filter(isOverdue).length;
  const progress = projectTasks.length ? Math.round((completedCount / projectTasks.length) * 100) : 0;

  const visibleTasks = projectTasks
    .filter((task) => (!dateFilter || task.date === dateFilter)
      && (statusFilter === "All statuses" || task.status === statusFilter)
      && (!search || `${task.title} ${task.zone ?? ""} ${team.find((member) => member.id === task.assigneeId)?.name ?? ""}`.toLowerCase().includes(search.toLowerCase())))
    .sort((first, second) => first.date.localeCompare(second.date));

  const hasDependencyWarning = (task) => {
    if (!task.milestone || !task.prerequisiteId) return false;
    const prerequisite = projectTasks.find((item) => item.id === task.prerequisiteId);
    return Boolean(prerequisite?.date && task.date && task.date < prerequisite.date);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!title.trim() || !date) return;
    onAddTask({
      id: createId(),
      title: title.trim(),
      date,
      status: "Pending",
      assigneeId,
      priority,
      zone: zone.trim(),
      milestone: false,
      prerequisiteId: "",
      subtasks: [],
    });
    setTitle("");
    setDate("");
    setAssigneeId("");
    setPriority("Medium");
    setZone("");
  };

  const toggleSelected = (taskId) => {
    setSelectedIds((current) => current.includes(taskId) ? current.filter((id) => id !== taskId) : [...current, taskId]);
  };

  const deleteSelected = () => {
    const removed = projectTasks.filter((task) => selectedIds.includes(task.id));
    if (!removed.length) return;
    removed.forEach((task) => onDeleteTask(task.id));
    setDeletedTasks(removed);
    setSelectedIds([]);
  };

  const deleteOne = (task) => {
    onDeleteTask(task.id);
    setDeletedTasks([task]);
  };

  const undoDelete = () => {
    deletedTasks.forEach((task) => onRestoreTask?.(task));
    setDeletedTasks([]);
  };

  const addSubtask = (task) => {
    const value = subtaskDraft.trim();
    if (!value) return;
    onUpdateTask(task.id, { subtasks: [...(task.subtasks ?? []), { id: createId(), title: value, completed: false }] });
    setSubtaskDraft("");
  };

  const clearFilters = () => {
    setDateFilter("");
    setStatusFilter("All statuses");
    setSearch("");
  };

  return (
    <section className="panel workspace-panel schedule-workspace-panel">
      <SectionHeading kicker="PROJECT TIMELINE" title="Schedule" detail={`${activeProject?.name ?? "No project selected"} · ${activeProject?.code ?? ""} · ${activeProject?.city ?? ""}`} action={<div className="view-toggle" aria-label="Schedule view"><button type="button" className={view === "Table" ? "active" : ""} onClick={() => setView("Table")}>Table</button><button type="button" className={view === "Timeline" ? "active" : ""} onClick={() => setView("Timeline")}>Timeline</button></div>} />

      <div className="schedule-summary-strip">
        <div className="schedule-progress-summary"><div className="schedule-progress-copy"><span>Overall progress</span><strong>{progress}%</strong></div><div className="schedule-progress-track"><span style={{ width: `${progress}%` }} /></div></div>
        <div className="schedule-count"><span className="count-dot pending" /><strong>{pendingCount}</strong><small>Pending</small></div>
        <div className="schedule-count"><span className="count-dot in-progress" /><strong>{progressCount}</strong><small>In progress</small></div>
        <div className="schedule-count"><span className="count-dot completed" /><strong>{completedCount}</strong><small>Completed</small></div>
        <div className="schedule-count"><span className="count-dot overdue" /><strong>{overdueCount}</strong><small>Overdue</small></div>
      </div>

      <form className="inline-add-form schedule-add-form" onSubmit={handleSubmit}>
        <input aria-label="Task name" placeholder="New milestone or task" value={title} onChange={(event) => setTitle(event.target.value)} required />
        <input aria-label="Task due date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
        <select aria-label="Assignee" value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}><option value="">Unassigned</option>{team.map((member) => <option value={member.id} key={member.id}>{member.name}</option>)}</select>
        <select aria-label="Priority" value={priority} onChange={(event) => setPriority(event.target.value)}>{["Low", "Medium", "High"].map((item) => <option key={item}>{item}</option>)}</select>
        <input aria-label="Zone or room" placeholder="Zone / room" value={zone} onChange={(event) => setZone(event.target.value)} />
        <button type="submit" className="primary-action">Add task <span>+</span></button>
      </form>

      <div className="list-filters schedule-filters">
        <label className="search-filter">Search<input type="search" placeholder="Search task, room, assignee" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>Date<input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option>{TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
        <button type="button" className="text-button" onClick={clearFilters}>Clear filters</button>
      </div>

      {selectedIds.length > 0 && (
        <div className="schedule-bulk-bar">
          <strong>{selectedIds.length} selected</strong>
          <select aria-label="Bulk status update" defaultValue="" onChange={(event) => { if (event.target.value) { selectedIds.forEach((taskId) => onUpdateTask(taskId, { status: event.target.value })); setSelectedIds([]); } }}><option value="" disabled>Set status</option>{TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
          <button type="button" className="quiet-danger" onClick={deleteSelected}>Delete selected</button>
          <button type="button" className="text-button" onClick={() => setSelectedIds([])}>Cancel</button>
        </div>
      )}

      {view === "Table" ? (
        <div className="data-table schedule-table schedule-enhanced-table">
          <div className="data-table-header schedule-table-header"><span><span className="sr-only">Select</span></span><span>TASK / MILESTONE</span><span>ASSIGNEE</span><span>DUE DATE</span><span>PRIORITY</span><span>STATUS</span><span>ACTION</span></div>
          {visibleTasks.length ? visibleTasks.map((task) => {
            const assignee = team.find((member) => member.id === task.assigneeId);
            const warning = hasDependencyWarning(task);
            const overdue = isOverdue(task);
            return (
              <div className="schedule-table-group" key={task.id}>
                <article className={`data-table-row schedule-task-row ${overdue ? "overdue-row" : ""}`}>
                  <label className="schedule-checkbox"><input type="checkbox" checked={selectedIds.includes(task.id)} onChange={() => toggleSelected(task.id)} aria-label={`Select ${task.title}`} /></label>
                  <div className="task-title-cell">
                    <i className={`task-status-dot ${task.status.toLowerCase().replaceAll(" ", "-")}`} />
                    <div className="schedule-title-stack">
                      <input className="task-inline-title" aria-label={`Edit title for ${task.title}`} value={task.title} onChange={(event) => onUpdateTask(task.id, { title: event.target.value })} />
                      <div className="task-tag-row"><span className={`priority-tag ${String(task.priority ?? "Medium").toLowerCase()}`}>{task.priority ?? "Medium"}</span>{task.zone && <span className="zone-tag">{task.zone}</span>}{task.milestone && <span className="milestone-tag">Milestone</span>}{warning && <span className="dependency-warning" title="Milestone is dated before its prerequisite">⚠ Dependency</span>}</div>
                    </div>
                  </div>
                  <select className="schedule-assignee-select" aria-label={`${task.title} assignee`} value={task.assigneeId ?? ""} onChange={(event) => onUpdateTask(task.id, { assigneeId: event.target.value })}><option value="">Unassigned</option>{team.map((member) => <option value={member.id} key={member.id}>{member.name}</option>)}</select>
                  <input className="task-inline-date" aria-label={`Edit due date for ${task.title}`} type="date" value={task.date} onChange={(event) => onUpdateTask(task.id, { date: event.target.value })} />
                  <select aria-label={`${task.title} priority`} value={task.priority ?? "Medium"} onChange={(event) => onUpdateTask(task.id, { priority: event.target.value })}>{["Low", "Medium", "High"].map((item) => <option key={item}>{item}</option>)}</select>
                  <select aria-label={`${task.title} status`} value={task.status} onChange={(event) => onUpdateTask(task.id, { status: event.target.value })}>{TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
                  <div className="schedule-row-actions"><button type="button" className="row-expand-button" onClick={() => { setExpandedId(expandedId === task.id ? "" : task.id); setSubtaskDraft(""); }} aria-label={`${expandedId === task.id ? "Collapse" : "Expand"} subtasks for ${task.title}`}>{expandedId === task.id ? "−" : "▸"}</button><button type="button" className="quiet-danger" onClick={() => deleteOne(task)} aria-label={`Delete ${task.title}`}>Delete</button></div>
                </article>
                {expandedId === task.id && (
                  <div className="schedule-subtask-drawer">
                    <div className="subtask-heading"><strong>Checklist</strong><span>{(task.subtasks ?? []).filter((item) => item.completed).length}/{(task.subtasks ?? []).length} complete</span></div>
                    {(task.subtasks ?? []).map((subtask) => (
                      <label className="subtask-row" key={subtask.id}><input type="checkbox" checked={subtask.completed} onChange={(event) => onUpdateTask(task.id, { subtasks: (task.subtasks ?? []).map((item) => item.id === subtask.id ? { ...item, completed: event.target.checked } : item) })} /><span className={subtask.completed ? "completed" : ""}>{subtask.title}</span></label>
                    ))}
                    <div className="subtask-add"><input value={subtaskDraft} onChange={(event) => setSubtaskDraft(event.target.value)} placeholder="Add checklist item" aria-label="New checklist item" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addSubtask(task); } }} /><button type="button" onClick={() => addSubtask(task)}>Add</button></div>
                    <div className="dependency-controls"><label><input type="checkbox" checked={Boolean(task.milestone)} onChange={(event) => onUpdateTask(task.id, { milestone: event.target.checked })} /> Milestone</label><label>Depends on<select value={task.prerequisiteId ?? ""} onChange={(event) => onUpdateTask(task.id, { prerequisiteId: event.target.value })}><option value="">None</option>{projectTasks.filter((item) => item.id !== task.id).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></label></div>
                  </div>
                )}
              </div>
            );
          }) : <p className="empty-state">No tasks match these filters.</p>}
        </div>
      ) : (
        <div className="schedule-timeline">
          {visibleTasks.length ? visibleTasks.map((task, index) => {
            const previous = index > 0 ? visibleTasks[index - 1] : null;
            const gapDays = previous ? Math.max(0, Math.round((new Date(`${task.date}T12:00:00`) - new Date(`${previous.date}T12:00:00`)) / 86400000)) : 0;
            return (
              <div className="timeline-node-wrap" key={task.id}>{index > 0 && <div className="timeline-gap"><span>{gapDays} day{gapDays === 1 ? "" : "s"}</span></div>}<article className={`timeline-node ${task.status.toLowerCase().replaceAll(" ", "-")} ${isOverdue(task) ? "overdue" : ""}`}><span className="timeline-node-dot" /><div><strong>{task.title}</strong><small>{formatDate(task.date)} · {task.status}</small></div>{task.zone && <span className="zone-tag">{task.zone}</span>}{hasDependencyWarning(task) && <span className="dependency-warning">⚠ Dependency</span>}</article></div>
            );
          }) : <p className="empty-state">No tasks match these filters.</p>}
        </div>
      )}

      {deletedTasks.length > 0 && <div className="undo-toast" role="status"><span>{deletedTasks.length > 1 ? `${deletedTasks.length} tasks deleted` : "Task deleted"}</span><button type="button" onClick={undoDelete}>Undo</button></div>}
    </section>
  );
}

export function MaterialsView({ materials, projects = [], activeProject, activeProjectId, tasks = [], onAddMaterial, onQuantityChange, onUpdateMaterial, onDeleteMaterial, onRestoreMaterial }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Ceiling");
  const [quantity, setQuantity] = useState(0);
  const [ordered, setOrdered] = useState(0);
  const [allocated, setAllocated] = useState(0);
  const [threshold, setThreshold] = useState(5);
  const [unit, setUnit] = useState("units");
  const [zone, setZone] = useState("");
  const [vendor, setVendor] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [arrival, setArrival] = useState("");
  const [milestoneId, setMilestoneId] = useState("");
  const [specNotes, setSpecNotes] = useState("");
  const [wastageBuffer, setWastageBuffer] = useState(true);
  const [wastagePercent, setWastagePercent] = useState(5);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState(activeProject?.id ?? "All projects");
  const [zoneFilter, setZoneFilter] = useState("All zones");
  const [statusFilter, setStatusFilter] = useState("All status");
  const [selectedIds, setSelectedIds] = useState([]);
  const [expandedId, setExpandedId] = useState("");
  const [deletedMaterials, setDeletedMaterials] = useState([]);

  useEffect(() => setProjectFilter(activeProject?.id ?? "All projects"), [activeProject?.id]);

  const today = new Date().toISOString().slice(0, 10);
  const isLow = (item) => Number(item.quantity ?? 0) <= Number(item.lowStockAt ?? 0);
  const isShortage = (item) => Number(item.allocated ?? 0) > Number(item.quantity ?? 0);
  const isOverdue = (item) => Boolean(item.expectedArrival) && item.expectedArrival < today && Number(item.deliveredQuantity ?? 0) < Number(item.ordered ?? item.quantity ?? 0);
  const statusFor = (item) => isShortage(item) ? "Shortage" : isLow(item) ? "Low stock" : "Ready";
  const zones = [...new Set(materials.map((item) => item.zone).filter(Boolean))];

  const visibleMaterials = materials.filter((item) => {
    const matchesProject = projectFilter === "All projects" || item.projectId === projectFilter;
    const matchesZone = zoneFilter === "All zones" || item.zone === zoneFilter;
    const haystack = `${item.name} ${item.category} ${item.zone ?? ""} ${item.vendor ?? ""} ${item.poNumber ?? ""} ${item.specNotes ?? ""}`.toLowerCase();
    return matchesProject && matchesZone && (!search || haystack.includes(search.toLowerCase())) && (statusFilter === "All status" || statusFor(item) === statusFilter);
  });

  const lowCount = visibleMaterials.filter(isLow).length;
  const shortageCount = visibleMaterials.filter(isShortage).length;
  const overdueCount = visibleMaterials.filter(isOverdue).length;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onAddMaterial({
      id: createId(), name: name.trim(), category, quantity: Number(quantity), ordered: Number(ordered), allocated: Number(allocated), onSite: Number(quantity),
      lowStockAt: Number(threshold), wastageBuffer, wastagePercent: Number(wastagePercent), unit, zone: zone.trim(), vendor: vendor.trim(), poNumber: poNumber.trim(),
      expectedArrival: arrival, deliveredQuantity: 0, specNotes: specNotes.trim(), milestoneId, status: "Ordered", imageUrl: "",
    });
    setName(""); setQuantity(0); setOrdered(0); setAllocated(0); setThreshold(5); setUnit("units"); setZone(""); setVendor(""); setPoNumber(""); setArrival(""); setMilestoneId(""); setSpecNotes(""); setWastageBuffer(true); setWastagePercent(5);
  };

  const toggleSelected = (id) => setSelectedIds((current) => current.includes(id) ? current.filter((itemId) => itemId !== id) : [...current, id]);
  const deleteSelected = () => {
    const removed = visibleMaterials.filter((item) => selectedIds.includes(item.id));
    removed.forEach((item) => onDeleteMaterial(item.id));
    setDeletedMaterials(removed);
    setSelectedIds([]);
  };
  const deleteOne = (item) => { onDeleteMaterial(item.id); setDeletedMaterials([item]); };
  const undoDelete = () => { deletedMaterials.forEach((item) => onRestoreMaterial?.(item)); setDeletedMaterials([]); };
  const clearFilters = () => { setSearch(""); setProjectFilter(activeProject?.id ?? "All projects"); setZoneFilter("All zones"); setStatusFilter("All status"); };

  const exportCsv = () => {
    const headers = ["Project", "Item", "Category", "Zone", "On-site", "Ordered", "Allocated", "Reorder threshold", "Wastage buffer", "Wastage %", "Vendor", "PO number", "Expected arrival", "Delivered", "Spec notes", "Milestone", "Readiness"];
    const rows = visibleMaterials.map((item) => {
      const milestone = tasks.find((task) => task.id === item.milestoneId);
      const blocker = isShortage(item) || isOverdue(item) || (milestone?.date && item.expectedArrival && item.expectedArrival > milestone.date);
      return [projects.find((project) => project.id === item.projectId)?.name ?? "", item.name, item.category, item.zone ?? "", item.quantity ?? 0, item.ordered ?? 0, item.allocated ?? 0, item.lowStockAt ?? 0, item.wastageBuffer ? "On" : "Off", item.wastagePercent ?? 0, item.vendor ?? "", item.poNumber ?? "", item.expectedArrival ?? "", item.deliveredQuantity ?? 0, item.specNotes ?? "", milestone?.title ?? "", blocker ? "Blocked" : "Ready"];
    });
    const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const blob = new Blob([[headers, ...rows].map((row) => row.map(escape).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${activeProject?.code ?? "project"}-materials-report.csv`; document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  };

  const projectTasks = tasks.filter((task) => task.projectId === (projectFilter === "All projects" ? activeProjectId : projectFilter));

  return (
    <section className="panel workspace-panel materials-workspace-panel">
      <SectionHeading kicker="SITE INVENTORY" title="Materials" detail={`${visibleMaterials.length} supplies · ${lowCount} low stock · ${shortageCount} shortages`} action={<div className="material-export-actions"><button type="button" className="text-button" onClick={exportCsv}>CSV</button><button type="button" className="text-button" onClick={() => window.print()}>PDF</button></div>} />

      <div className="material-summary-strip">
        <div><span className="material-summary-icon stock-icon" aria-hidden="true">◆</span><span>On-site quantity</span><strong>{visibleMaterials.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0)}</strong></div>
        <div><span className="material-summary-icon ordered-icon" aria-hidden="true">▱</span><span>Ordered</span><strong>{visibleMaterials.reduce((sum, item) => sum + Number(item.ordered ?? 0), 0)}</strong></div>
        <div><span className="material-summary-icon low-icon" aria-hidden="true">↘</span><span>Low stock</span><strong>{lowCount}</strong></div>
        <div><span className="material-summary-icon shortage-icon" aria-hidden="true">!</span><span>Shortages</span><strong>{shortageCount}</strong></div>
        <div><span className="material-summary-icon overdue-icon" aria-hidden="true">◷</span><span>Overdue shipments</span><strong>{overdueCount}</strong></div>
      </div>

      <form className="inline-add-form material-add-form materials-enhanced-form" onSubmit={handleSubmit}>
        <input aria-label="Material name" placeholder="Material name" value={name} onChange={(event) => setName(event.target.value)} required />
        <select aria-label="Material category" value={category} onChange={(event) => setCategory(event.target.value)}><option>Ceiling</option><option>Electrical</option><option>Finishes</option></select>
        <input aria-label="On-site quantity" type="number" min="0" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        <input aria-label="Ordered quantity" type="number" min="0" value={ordered} onChange={(event) => setOrdered(event.target.value)} />
        <input aria-label="Allocated quantity" type="number" min="0" value={allocated} onChange={(event) => setAllocated(event.target.value)} />
        <input aria-label="Reorder threshold" type="number" min="0" value={threshold} onChange={(event) => setThreshold(event.target.value)} />
        <input aria-label="Stock unit" placeholder="Unit" value={unit} onChange={(event) => setUnit(event.target.value)} />
        <input aria-label="Zone or room" placeholder="Zone / room" value={zone} onChange={(event) => setZone(event.target.value)} />
        <input aria-label="Vendor" placeholder="Vendor" value={vendor} onChange={(event) => setVendor(event.target.value)} />
        <input aria-label="PO number" placeholder="PO number" value={poNumber} onChange={(event) => setPoNumber(event.target.value)} />
        <input aria-label="Expected arrival" type="date" value={arrival} onChange={(event) => setArrival(event.target.value)} />
        <select aria-label="Schedule milestone" value={milestoneId} onChange={(event) => setMilestoneId(event.target.value)}><option value="">No milestone link</option>{projectTasks.map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}</select>
        <input className="material-spec-input" aria-label="Specification notes" placeholder="Wattage, color temp, frame rating" value={specNotes} onChange={(event) => setSpecNotes(event.target.value)} />
        <label className="wastage-toggle"><input type="checkbox" checked={wastageBuffer} onChange={(event) => setWastageBuffer(event.target.checked)} /> Wastage buffer</label>
        <input aria-label="Wastage percentage" type="number" min="0" value={wastagePercent} onChange={(event) => setWastagePercent(event.target.value)} />
        <button type="submit" className="primary-action">Add material <span>+</span></button>
      </form>

      <div className="list-filters material-filters">
        <label className="search-filter">Search<input type="search" placeholder="Search item, vendor, PO, specs" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>Project<select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}><option>All projects</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>
        <label>Zone<select value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)}><option>All zones</option>{zones.map((zone) => <option value={zone} key={zone}>{zone}</option>)}</select></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All status</option><option>Ready</option><option>Low stock</option><option>Shortage</option></select></label>
        <button type="button" className="text-button" onClick={clearFilters}>Clear filters</button>
      </div>

      {selectedIds.length > 0 && <div className="material-bulk-bar"><strong>{selectedIds.length} selected</strong><select aria-label="Bulk status" defaultValue="" onChange={(event) => { if (event.target.value) { selectedIds.forEach((id) => onUpdateMaterial(id, { status: event.target.value })); setSelectedIds([]); } }}><option value="" disabled>Set status</option><option>Ready</option><option>Low stock</option><option>Shortage</option></select><button type="button" className="quiet-danger" onClick={deleteSelected}>Delete selected</button><button type="button" className="text-button" onClick={() => setSelectedIds([])}>Cancel</button></div>}

      <div className="material-table material-inventory-grid">
        {visibleMaterials.length ? visibleMaterials.map((item) => {
          const stockStatus = statusFor(item);
          const milestone = tasks.find((task) => task.id === item.milestoneId);
          const arrivalBlocker = milestone?.date && item.expectedArrival && item.expectedArrival > milestone.date;
          const blocked = isShortage(item) || isOverdue(item) || arrivalBlocker;
          const stockBadgeClass = stockStatus.toLowerCase().replaceAll(" ", "-");
          return (
            <article className={`material-card ${isOverdue(item) ? "shipment-overdue" : ""}`} key={item.id}>
              <header className="material-card-header">
                <label className="material-checkbox"><input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelected(item.id)} aria-label={`Select ${item.name}`} /></label>
                <div className="material-card-media">
                  {item.imageUrl
                    ? <img src={item.imageUrl} alt={item.name} onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                    : <span className="material-image-fallback" aria-label="Material icon">▦</span>}
                </div>
                <button type="button" className="material-card-expand" onClick={() => setExpandedId(expandedId === item.id ? "" : item.id)} aria-label={`Expand ${item.name}`}>{expandedId === item.id ? "−" : "+"}</button>
              </header>

              <div className="material-card-copy">
                <div className="material-card-title"><span className="category-kicker">{item.category}</span><span className={`stock-badge ${stockBadgeClass}`}>{stockStatus}</span></div>
                <h3>{item.name}</h3>
                <p>{item.zone || "Unzoned"} · {item.vendor || "No vendor"}</p>
              </div>

              <div className="material-card-metrics">
                <div><span>On site</span><strong>{item.quantity ?? 0} <small>{item.unit}</small></strong></div>
                <div><span>Ordered</span><strong>{item.ordered ?? 0}</strong></div>
                <div><span>Allocated</span><strong>{item.allocated ?? 0}</strong></div>
              </div>

              <div className="material-card-progress">
                <div><span>Stock level</span><strong>{item.lowStockAt ?? 0} min</strong></div>
                <div className="material-stock-track"><span className={stockBadgeClass} style={{ width: `${Math.min(100, (Number(item.quantity ?? 0) / Math.max(1, Number(item.lowStockAt ?? 1))) * 50)}%` }} /></div>
              </div>

              <div className="material-card-details">
                <div><span>PO</span><strong>{item.poNumber || "—"}</strong></div>
                <div><span>Unit price</span><strong>{item.pricePerUnit ? formatINR(item.pricePerUnit) : "—"}</strong></div>
                <div><span>Arrival</span><strong className={isOverdue(item) ? "overdue-text" : ""}>{formatDate(item.expectedArrival)}</strong></div>
                <div><span>Stock value</span><strong>{item.pricePerUnit ? formatINR((Number(item.quantity) || 0) * (Number(item.pricePerUnit) || 0)) : "—"}</strong></div>
              </div>

              <div className="material-card-footer">
                <span className={blocked ? "readiness-blocked" : "readiness-ready"}>{blocked ? "Blocked" : "Ready"}</span>
                <div><button type="button" className="quantity-step" onClick={() => onQuantityChange(item.id, Math.max(0, Number(item.quantity ?? 0) - 1))} aria-label={`Decrease ${item.name}`}>−</button><strong>{item.quantity ?? 0}</strong><button type="button" className="quantity-step" onClick={() => onQuantityChange(item.id, Number(item.quantity ?? 0) + 1)} aria-label={`Increase ${item.name}`}>+</button></div>
                <button type="button" className="quiet-danger" onClick={() => deleteOne(item)} aria-label={`Delete ${item.name}`}>Delete</button>
              </div>

              {expandedId === item.id && <div className="material-detail-drawer">
                <label>Ordered<input type="number" min="0" value={item.ordered ?? 0} onChange={(event) => onUpdateMaterial(item.id, { ordered: Number(event.target.value) })} /></label>
                <label>Allocated<input type="number" min="0" value={item.allocated ?? 0} onChange={(event) => onUpdateMaterial(item.id, { allocated: Number(event.target.value) })} /></label>
                <label>On-site<input type="number" min="0" value={item.quantity ?? 0} onChange={(event) => onUpdateMaterial(item.id, { quantity: Number(event.target.value), onSite: Number(event.target.value) })} /></label>
                <label>Reorder threshold<input type="number" min="0" value={item.lowStockAt ?? 0} onChange={(event) => onUpdateMaterial(item.id, { lowStockAt: Number(event.target.value) })} /></label>
                <label>Unit price (₹)<input type="number" min="0" value={item.pricePerUnit ?? 0} onChange={(event) => onUpdateMaterial(item.id, { pricePerUnit: Number(event.target.value) })} /></label>
                <label>Vendor<input value={item.vendor ?? ""} onChange={(event) => onUpdateMaterial(item.id, { vendor: event.target.value })} /></label>
                <label>PO number<input value={item.poNumber ?? ""} onChange={(event) => onUpdateMaterial(item.id, { poNumber: event.target.value })} /></label>
                <label>Expected arrival<input type="date" value={item.expectedArrival ?? ""} onChange={(event) => onUpdateMaterial(item.id, { expectedArrival: event.target.value })} /></label>
                <label>Delivered quantity<input type="number" min="0" value={item.deliveredQuantity ?? 0} onChange={(event) => onUpdateMaterial(item.id, { deliveredQuantity: Number(event.target.value) })} /></label>
                <label>Milestone<select value={item.milestoneId ?? ""} onChange={(event) => onUpdateMaterial(item.id, { milestoneId: event.target.value })}><option value="">No milestone link</option>{tasks.filter((task) => task.projectId === item.projectId).map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}</select></label>
                <label className="material-detail-spec">Spec notes<input value={item.specNotes ?? ""} onChange={(event) => onUpdateMaterial(item.id, { specNotes: event.target.value })} /></label>
                <label className="wastage-detail"><input type="checkbox" checked={Boolean(item.wastageBuffer)} onChange={(event) => onUpdateMaterial(item.id, { wastageBuffer: event.target.checked })} /> Wastage buffer <input type="number" min="0" value={item.wastagePercent ?? 5} onChange={(event) => onUpdateMaterial(item.id, { wastagePercent: Number(event.target.value) })} />%</label>
              </div>}
            </article>
          );
        }) : <p className="empty-state">No materials match these filters.</p>}
      </div>

      {deletedMaterials.length > 0 && <div className="undo-toast" role="status"><span>{deletedMaterials.length > 1 ? `${deletedMaterials.length} materials deleted` : "Material deleted"}</span><button type="button" onClick={undoDelete}>Undo</button></div>}
    </section>
  );
}

export function CeilingsView({ items, ceilingItems, activeProject, onAddCeilingItem, onUpdateCeilingItem, onDeleteCeilingItem, onAddExpense, onNavigate }) {
  const visualizerRef = useRef(null);
  const [room, setRoom] = useState("");
  const [ceilingType, setCeilingType] = useState(CEILING_TYPES[0]);
  const [lightingType, setLightingType] = useState(LIGHTING_TYPES[0]);
  const [colorMode, setColorMode] = useState(colorModes[0]);
  const [finish, setFinish] = useState(finishOptions[0]);
  const [wattage, setWattage] = useState(12);
  const [fixtureCount, setFixtureCount] = useState(4);
  const [selectedVisualizerItemId, setSelectedVisualizerItemId] = useState("");
  const [showCeiling, setShowCeiling] = useState(true);
  const [showLed, setShowLed] = useState(true);
  const [showCob, setShowCob] = useState(true);
  const [showFan, setShowFan] = useState(false);
  const [wallColor, setWallColor] = useState(WALL_COLORS[0].hex);
  const [roomLength, setRoomLength] = useState(15);
  const [roomWidth, setRoomWidth] = useState(12);
  const [roomHeight, setRoomHeight] = useState(10);
  const [activePreset, setActivePreset] = useState("corner");
  const [captureStatus, setCaptureStatus] = useState("");
  const [estimatorWastage, setEstimatorWastage] = useState(8);
  const [estimatorSent, setEstimatorSent] = useState("");

  const projectItems = (items ?? ceilingItems ?? []).filter((item) => item.projectId === activeProject?.id);
  const selectedVisualizerItem = projectItems.find((item) => item.id === selectedVisualizerItemId) ?? projectItems[0];

  const getStagePercent = (stage) => {
    const idx = Math.max(0, INSTALLATION_STAGES.indexOf(stage));
    return Math.round((idx / Math.max(1, INSTALLATION_STAGES.length - 1)) * 100);
  };

  const avgProgress = projectItems.length
    ? Math.round(projectItems.reduce((sum, item) => sum + getStagePercent(item.stage), 0) / projectItems.length)
    : 0;
  const completedCount = projectItems.filter((item) => item.stage === "Completed").length;
  const totalWatts = projectItems.reduce((sum, item) => sum + (Number(item.wattage) || 0) * (Number(item.fixtureCount) || 0), 0);
  const totalFixtures = projectItems.reduce((sum, item) => sum + (Number(item.fixtureCount) || 0), 0);
  const selectedWatts = selectedVisualizerItem
    ? (Number(selectedVisualizerItem.wattage) || 0) * (Number(selectedVisualizerItem.fixtureCount) || 0)
    : null;

  const estAreaSqft = Math.max(1, Math.round(roomLength * roomWidth));
  const liveEstimate = estimateCeilingMaterials(
    estAreaSqft,
    estimatorWastage,
    selectedVisualizerItem?.ceilingType ?? ceilingType,
  );

  const colorModeClass = (mode) => mode === "Cool white" ? "cool" : mode === "RGB" ? "rgb" : "warm";

  useEffect(() => {
    if (selectedVisualizerItem && selectedVisualizerItem.id !== selectedVisualizerItemId) {
      setSelectedVisualizerItemId(selectedVisualizerItem.id);
    }
    if (!selectedVisualizerItem && selectedVisualizerItemId) setSelectedVisualizerItemId("");
  }, [selectedVisualizerItem, selectedVisualizerItemId]);

  const handleCameraPreset = (preset) => {
    setActivePreset(preset);
    visualizerRef.current?.setCameraView(preset);
  };

  const handleScreenshot = () => {
    const dataUrl = visualizerRef.current?.captureScreenshot();
    if (!dataUrl) {
      setCaptureStatus("Screenshot unavailable");
      window.setTimeout(() => setCaptureStatus(""), 2500);
      return;
    }
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    const slug = (selectedVisualizerItem?.room ?? activeProject?.name ?? "room").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    anchor.download = `${slug}-3d-ceiling.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setCaptureStatus("PNG saved!");
    window.setTimeout(() => setCaptureStatus(""), 2500);
  };

  const handleLogEstimate = () => {
    if (!activeProject || !onAddExpense) return;
    onAddExpense({
      id: createId(),
      title: `${selectedVisualizerItem?.room ?? "Ceiling"} estimate (${estAreaSqft} sq.ft)`,
      category: "Ceiling",
      amount: liveEstimate.estCost,
      date: new Date().toISOString().slice(0, 10),
      vendor: "Auto-estimator",
      notes: `${liveEstimate.gypsumSheets} boards, ${liveEstimate.giChannels} GI channels, ${liveEstimate.popBags} POP bags${liveEstimate.ledRolls ? `, ${liveEstimate.ledRolls} LED rolls` : ""}`,
    });
    setEstimatorSent(`Added ${formatINR(liveEstimate.estCost)} to Budget`);
    window.setTimeout(() => setEstimatorSent(""), 3200);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!activeProject || !room.trim()) return;
    const newItem = {
      id: createId(),
      room: room.trim(),
      ceilingType,
      lightingType,
      colorMode,
      wattage: Math.max(1, Math.min(500, Number(wattage) || 1)),
      fixtureCount: Math.max(1, Math.min(200, Number(fixtureCount) || 1)),
      finish,
      stage: INSTALLATION_STAGES[0],
    };
    onAddCeilingItem(newItem);
    setSelectedVisualizerItemId(newItem.id);
    setRoom("");
  };

  return (
    <>
      <section className="panel workspace-panel virtual-lab-panel">
        <div className="virtual-lab-heading">
          <div>
            <span className="section-kicker">THREE-D DESIGN STUDIO</span>
            <h2>Virtual room lab</h2>
            <p>{activeProject?.name ?? "Select a project"} · live ceiling, lighting &amp; dimension preview</p>
          </div>
          <div className="virtual-lab-header-controls">
            <label className="visual-room-select">
              <span>Preview room</span>
              <select aria-label="Select room for 3D preview" value={selectedVisualizerItem?.id ?? ""} onChange={(event) => setSelectedVisualizerItemId(event.target.value)}>
                <option value="" disabled>Select a room</option>
                {projectItems.map((item) => <option key={item.id} value={item.id}>{item.room}</option>)}
              </select>
            </label>
            <button type="button" className="secondary-action scene-capture-button" onClick={handleScreenshot}>
              {captureStatus || "Save PNG"}
            </button>
          </div>
        </div>

        <div className="scene-camera-bar" role="group" aria-label="3D camera presets">
          {[
            { id: "corner", label: "Corner view" },
            { id: "top", label: "Top plan" },
            { id: "eye", label: "Eye-level" },
            { id: "reset", label: "Reset camera" },
          ].map((preset) => (
            <button
              type="button"
              key={preset.id}
              className={`scene-preset-btn ${activePreset === preset.id ? "active" : ""}`}
              onClick={() => handleCameraPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
          <span className="scene-dims-pill">{roomLength} × {roomWidth} × {roomHeight} ft · {estAreaSqft} sq.ft</span>
        </div>

        <div className="virtual-lab-content">
          <div className="virtual-scene-frame">
            <Suspense fallback={<div className="visualizer-fallback">Preparing the 3D room…</div>}>
              <RoomVisualizer3D
                ref={visualizerRef}
                key={`${activeProject?.id ?? "no-project"}-${selectedVisualizerItem?.id ?? "no-room"}`}
                ceilingType={selectedVisualizerItem?.ceilingType ?? ceilingType}
                colorMode={selectedVisualizerItem?.colorMode ?? colorMode}
                lightingType={selectedVisualizerItem?.lightingType ?? lightingType}
                finish={selectedVisualizerItem?.finish ?? finish}
                wattage={selectedVisualizerItem?.wattage ?? wattage}
                fixtureCount={selectedVisualizerItem?.fixtureCount ?? fixtureCount}
                showCeiling={showCeiling}
                showLed={showLed}
                showCob={showCob}
                showFan={showFan}
                wallColor={wallColor}
                roomLength={roomLength}
                roomWidth={roomWidth}
                roomHeight={roomHeight}
              />
            </Suspense>
            <span className="scene-badge"><i /> REAL-TIME PREVIEW</span>
            <span className="scene-orbit-hint">Drag to orbit · Scroll to zoom · Double-click to reset</span>
          </div>
          <div className="virtual-scene-controls">
            <div className="scene-room-summary">
              <span className="room-number">3D</span>
              <div>
                <strong>{selectedVisualizerItem?.room ?? "No room selected"}</strong>
                <small>{selectedVisualizerItem?.ceilingType ?? "Add a ceiling item to begin"}</small>
              </div>
              {selectedVisualizerItem && (
                <span className={`scene-mode-pill ${colorModeClass(selectedVisualizerItem.colorMode)}`}>
                  {selectedVisualizerItem.colorMode}
                </span>
              )}
            </div>

            <span className="section-kicker scene-controls-label">VISIBLE DESIGN LAYERS</span>
            <label className="scene-layer-toggle">
              <span><strong>POP ceiling</strong><small>Ceiling shell and profile</small></span>
              <input type="checkbox" checked={showCeiling} onChange={(event) => setShowCeiling(event.target.checked)} />
              <i aria-hidden="true" />
            </label>
            <label className="scene-layer-toggle">
              <span><strong>LED cove strips</strong><small>{selectedVisualizerItem?.colorMode ?? colorMode} indirect lighting</small></span>
              <input type="checkbox" checked={showLed} onChange={(event) => setShowLed(event.target.checked)} />
              <i aria-hidden="true" />
            </label>
            <label className="scene-layer-toggle">
              <span><strong>COB spotlights</strong><small>{selectedVisualizerItem?.fixtureCount ?? 0} fixtures · {selectedVisualizerItem?.wattage ?? 0}W each</small></span>
              <input type="checkbox" checked={showCob} onChange={(event) => setShowCob(event.target.checked)} />
              <i aria-hidden="true" />
            </label>
            <label className="scene-layer-toggle">
              <span><strong>Ceiling fan</strong><small>Modern 3-blade fixture</small></span>
              <input type="checkbox" checked={showFan} onChange={(event) => setShowFan(event.target.checked)} />
              <i aria-hidden="true" />
            </label>

            <div className="scene-wall-picker">
              <span className="section-kicker">WALL PAINT COLOR</span>
              <div className="scene-wall-swatches" role="radiogroup" aria-label="Wall paint color">
                {WALL_COLORS.map((swatch) => (
                  <button
                    type="button"
                    key={swatch.id}
                    role="radio"
                    aria-checked={wallColor === swatch.hex}
                    title={swatch.name}
                    aria-label={swatch.name}
                    className={`wall-swatch ${wallColor === swatch.hex ? "active" : ""}`}
                    style={{ background: swatch.hex }}
                    onClick={() => setWallColor(swatch.hex)}
                  />
                ))}
              </div>
            </div>

            <div className="scene-dim-sliders">
              <label>
                <span>Length <strong>{roomLength} ft</strong></span>
                <input type="range" min="10" max="24" value={roomLength} onChange={(event) => setRoomLength(Number(event.target.value))} />
              </label>
              <label>
                <span>Width <strong>{roomWidth} ft</strong></span>
                <input type="range" min="8" max="20" value={roomWidth} onChange={(event) => setRoomWidth(Number(event.target.value))} />
              </label>
              <label>
                <span>Height <strong>{roomHeight} ft</strong></span>
                <input type="range" min="8" max="13" step="0.5" value={roomHeight} onChange={(event) => setRoomHeight(Number(event.target.value))} />
              </label>
            </div>

            <div className="scene-design-summary">
              <div className="scene-summary-wide"><span>LIGHTING TYPE</span><strong>{selectedVisualizerItem?.lightingType ?? "Not configured"}</strong></div>
              <div><span>FINISH</span><strong>{selectedVisualizerItem?.finish ?? "Not selected"}</strong></div>
              <div><span>TOTAL LOAD</span><strong>{selectedWatts !== null ? `${selectedWatts} W` : "—"}</strong></div>
              <div className="scene-summary-wide"><span>STAGE</span><strong>{selectedVisualizerItem?.stage ?? "—"}</strong></div>
            </div>
          </div>
        </div>

        <div className="ceiling-estimator-box">
          <div className="ceiling-estimator-head">
            <div>
              <span className="section-kicker">AUTO MATERIAL ESTIMATOR</span>
              <h3>Quick ceiling BOQ · {estAreaSqft} sq.ft</h3>
              <small>Calculated live from room dimensions ({roomLength} × {roomWidth} ft) with {estimatorWastage}% wastage buffer.</small>
            </div>
            <div className="ceiling-estimator-controls">
              <label>
                Wastage %
                <input type="number" min="0" max="30" value={estimatorWastage} onChange={(event) => setEstimatorWastage(Math.max(0, Math.min(30, Number(event.target.value) || 0)))} />
              </label>
              {activeProject && onAddExpense && (
                <button type="button" className="primary-action" onClick={handleLogEstimate}>
                  Log to Budget <span>+</span>
                </button>
              )}
              {onNavigate && (
                <button type="button" className="secondary-action" onClick={() => onNavigate("Budget")}>
                  Open Budget
                </button>
              )}
            </div>
          </div>
          {estimatorSent && <p className="estimator-toast" role="status">{estimatorSent}</p>}
          <div className="ceiling-estimator-grid">
            <div><span>Gypsum boards</span><strong>{liveEstimate.gypsumSheets}</strong><small>sheets (24 sq.ft ea)</small></div>
            <div><span>GI channels</span><strong>{liveEstimate.giChannels}</strong><small>frame lengths</small></div>
            <div><span>POP bags</span><strong>{liveEstimate.popBags}</strong><small>fine grade bags</small></div>
            <div><span>LED strips</span><strong>{liveEstimate.ledRolls}</strong><small>5m cove rolls</small></div>
            {liveEstimate.woodBattens > 0 && <div><span>Wood battens</span><strong>{liveEstimate.woodBattens}</strong><small>slat lengths</small></div>}
            <div className="estimator-cost-tile"><span>Est. total cost</span><strong>{formatINR(liveEstimate.estCost)}</strong><small>incl. ₹65/sq.ft labor</small></div>
          </div>
        </div>
      </section>

      <section className="panel workspace-panel ceiling-workspace-panel">
        <SectionHeading kicker="CEILING & LIGHTING" title="Interior systems" detail={`${activeProject?.name ?? "No project selected"} · room-by-room installation tracker`} />

        <div className="ceiling-summary-strip">
          <div className="ceiling-progress-summary">
            <div className="schedule-progress-copy"><span>Average ceiling progress</span><strong>{avgProgress}%</strong></div>
            <div className="schedule-progress-track"><span style={{ width: `${avgProgress}%` }} /></div>
          </div>
          <div className="ceiling-stat-card"><span>Rooms tracked</span><strong>{projectItems.length}</strong><small>{completedCount} completed</small></div>
          <div className="ceiling-stat-card"><span>Total fixtures</span><strong>{totalFixtures}</strong><small>across all rooms</small></div>
          <div className="ceiling-stat-card"><span>Lighting load</span><strong>{totalWatts}<small className="stat-unit">W</small></strong><small>combined wattage</small></div>
        </div>

        <form className="inline-add-form ceiling-add-form" onSubmit={handleSubmit}>
          <input aria-label="Room name" placeholder="Room / section" value={room} onChange={(event) => setRoom(event.target.value)} required />
          <select aria-label="Ceiling type" value={ceilingType} onChange={(event) => setCeilingType(event.target.value)}>{CEILING_TYPES.map((type) => <option key={type}>{type}</option>)}</select>
          <select aria-label="Lighting type" value={lightingType} onChange={(event) => setLightingType(event.target.value)}>{LIGHTING_TYPES.map((type) => <option key={type}>{type}</option>)}</select>
          <select aria-label="Finish" value={finish} onChange={(event) => setFinish(event.target.value)}>{finishOptions.map((option) => <option key={option}>{option}</option>)}</select>
          <select aria-label="Color mode" value={colorMode} onChange={(event) => setColorMode(event.target.value)}>{colorModes.map((mode) => <option key={mode}>{mode}</option>)}</select>
          <input aria-label="Watts per fixture" type="number" min="1" max="500" placeholder="Watts" value={wattage} onChange={(event) => setWattage(Math.max(1, Math.min(500, Number(event.target.value) || 1)))} />
          <input aria-label="Fixture count" type="number" min="1" max="200" placeholder="Fixtures" value={fixtureCount} onChange={(event) => setFixtureCount(Math.max(1, Math.min(200, Number(event.target.value) || 1)))} />
          <button type="submit" className="primary-action" disabled={!activeProject}>Add ceiling / light item <span>+</span></button>
        </form>

        <div className="ceiling-items-grid">
          {projectItems.map((item, index) => {
            const pct = getStagePercent(item.stage);
            const itemWatts = (Number(item.wattage) || 0) * (Number(item.fixtureCount) || 0);
            const isActivePreview = selectedVisualizerItem?.id === item.id;
            return (
              <article className={`ceiling-work-item ${isActivePreview ? "active-preview" : ""}`} key={item.id}>
                <div className="ceiling-work-item-heading">
                  <span className="room-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="ceiling-item-title-block">
                    <h3>{item.room}</h3>
                    <label className="sr-only" htmlFor={`ceiling-type-${item.id}`}>Ceiling type for {item.room}</label>
                    <select id={`ceiling-type-${item.id}`} className="ceiling-type-select" value={item.ceilingType} onChange={(event) => onUpdateCeilingItem(item.id, { ceilingType: event.target.value })}>
                      {CEILING_TYPES.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </div>
                  <div className="ceiling-card-top-actions">
                    <button
                      type="button"
                      className={`ceiling-preview-button ${isActivePreview ? "active" : ""}`}
                      onClick={() => setSelectedVisualizerItemId(item.id)}
                      aria-pressed={isActivePreview}
                    >
                      {isActivePreview ? "Live 3D" : "Preview"}
                    </button>
                    <button type="button" className="quiet-danger" onClick={() => onDeleteCeilingItem(item.id)} aria-label={`Remove ${item.room} ceiling item`}>Remove</button>
                  </div>
                </div>

                <div className="ceiling-item-lighting">
                  <span className={`lighting-indicator ${colorModeClass(item.colorMode)}`} aria-hidden="true" />
                  <div className="ceiling-item-lighting-copy">
                    <label className="sr-only" htmlFor={`lighting-type-${item.id}`}>Lighting type for {item.room}</label>
                    <select id={`lighting-type-${item.id}`} className="ceiling-lighting-select" value={item.lightingType} onChange={(event) => onUpdateCeilingItem(item.id, { lightingType: event.target.value })}>
                      {LIGHTING_TYPES.map((type) => <option key={type}>{type}</option>)}
                    </select>
                    <small>{item.colorMode} · {item.wattage}W × {item.fixtureCount} = {itemWatts}W total</small>
                  </div>
                </div>

                <div className="ceiling-item-specs">
                  <label>Finish<select value={item.finish} onChange={(event) => onUpdateCeilingItem(item.id, { finish: event.target.value })}>{finishOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
                  <label>Color<select value={item.colorMode} onChange={(event) => onUpdateCeilingItem(item.id, { colorMode: event.target.value })}>{colorModes.map((mode) => <option key={mode}>{mode}</option>)}</select></label>
                  <label>Watts<input type="number" min="1" max="500" value={item.wattage} onChange={(event) => onUpdateCeilingItem(item.id, { wattage: Math.max(1, Math.min(500, Number(event.target.value) || 1)) })} /></label>
                  <label>Fixtures<input type="number" min="1" max="200" value={item.fixtureCount} onChange={(event) => onUpdateCeilingItem(item.id, { fixtureCount: Math.max(1, Math.min(200, Number(event.target.value) || 1)) })} /></label>
                </div>

                <label className="ceiling-stage-control">
                  <span>Installation stage</span>
                  <select value={item.stage} onChange={(event) => onUpdateCeilingItem(item.id, { stage: event.target.value })}>
                    {INSTALLATION_STAGES.map((stage) => <option key={stage}>{stage}</option>)}
                  </select>
                </label>

                <div className="ceiling-stage-track">
                  <div className="module-track"><span className={pct === 100 ? "mint" : "lime"} style={{ width: `${pct}%` }} /></div>
                  <span>{pct}%</span>
                </div>
              </article>
            );
          })}
          {!projectItems.length && <p className="empty-state ceiling-empty-state">No ceiling items for this project yet. Add a room above to start tracking.</p>}
        </div>
      </section>
    </>
  );
}

export function TeamView({ team, tasks = [], activeProject, onAddMember, onUpdateMember, onDeleteMember }) {
  const [roleFilter, setRoleFilter] = useState("All roles");
  const [availabilityFilter, setAvailabilityFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState(TEAM_ROLES[0]);
  const [phone, setPhone] = useState("");

  const projectTasks = tasks.filter((task) => task.projectId === activeProject?.id);
  const availableCount = team.filter((member) => member.available).length;
  const awayCount = team.length - availableCount;
  const availabilityRate = team.length ? Math.round((availableCount / team.length) * 100) : 0;
  const assignedOpenTasks = projectTasks.filter((task) => task.assigneeId && task.status !== "Completed").length;

  const visibleTeam = team.filter((member) => {
    const matchesRole = roleFilter === "All roles" || member.role === roleFilter;
    const matchesAvailability = availabilityFilter === "All"
      || (availabilityFilter === "Available" ? member.available : !member.available);
    const haystack = `${member.name} ${member.role} ${member.phone ?? ""} ${member.assignedTask ?? ""}`.toLowerCase();
    const matchesSearch = !search || haystack.includes(search.toLowerCase());
    return matchesRole && matchesAvailability && matchesSearch;
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onAddMember({
      id: createId(),
      name: name.trim(),
      role,
      phone: phone.trim(),
      assignedTask: "Unassigned",
      available: true,
    });
    setName("");
    setPhone("");
  };

  const getInitials = (fullName) => {
    const parts = String(fullName ?? "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "TM";
    return parts.slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  };

  const roleTone = (memberRole) => {
    const normalized = String(memberRole ?? "").toLowerCase();
    if (normalized.includes("engineer")) return "engineer";
    if (normalized.includes("contractor")) return "contractor";
    if (normalized.includes("electrician")) return "electrician";
    return "supervisor";
  };

  const hasActiveFilter = roleFilter !== "All roles" || availabilityFilter !== "All" || Boolean(search);

  return (
    <section className="panel workspace-panel team-workspace-panel">
      <SectionHeading
        kicker="PEOPLE & ASSIGNMENTS"
        title="Team directory"
        detail={`${team.length} team member${team.length === 1 ? "" : "s"} · ${availableCount} available · ${activeProject?.name ?? "All projects"}`}
      />

      <div className="team-summary-strip">
        <div className="team-progress-summary">
          <div className="schedule-progress-copy"><span>Availability rate</span><strong>{availabilityRate}%</strong></div>
          <div className="schedule-progress-track"><span style={{ width: `${availabilityRate}%` }} /></div>
        </div>
        <div className="team-stat-card"><span>Total members</span><strong>{team.length}</strong><small>{TEAM_ROLES.length} role groups</small></div>
        <div className="team-stat-card"><span>Available now</span><strong className="team-stat-mint">{availableCount}</strong><small>{awayCount} currently away</small></div>
        <div className="team-stat-card"><span>Active assignments</span><strong>{assignedOpenTasks}</strong><small>open tasks in {activeProject?.name ?? "project"}</small></div>
      </div>

      <form className="inline-add-form team-add-form" onSubmit={handleSubmit}>
        <input aria-label="Team member name" placeholder="Team member name" value={name} onChange={(event) => setName(event.target.value)} required />
        <select aria-label="Team role" value={role} onChange={(event) => setRole(event.target.value)}>{TEAM_ROLES.map((teamRole) => <option key={teamRole}>{teamRole}</option>)}</select>
        <input aria-label="Phone number" type="tel" placeholder="Phone (optional)" value={phone} onChange={(event) => setPhone(event.target.value)} />
        <button type="submit" className="primary-action">Add team member <span>+</span></button>
      </form>

      <div className="list-filters team-filters">
        <label className="search-filter">
          Search
          <input type="search" placeholder="Search name, role, phone, or assignment" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label>
          Role
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option>All roles</option>
            {TEAM_ROLES.map((teamRole) => <option key={teamRole}>{teamRole}</option>)}
          </select>
        </label>
        <div className="team-availability-filter">
          <span>Status</span>
          <div className="view-toggle" role="group" aria-label="Filter team by availability">
            {["All", "Available", "Away"].map((option) => (
              <button type="button" key={option} className={availabilityFilter === option ? "active" : ""} onClick={() => setAvailabilityFilter(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>
        {hasActiveFilter && (
          <button type="button" className="text-button" onClick={() => { setRoleFilter("All roles"); setAvailabilityFilter("All"); setSearch(""); }}>
            Clear filters
          </button>
        )}
      </div>

      <div className="team-grid">
        {visibleTeam.map((member) => {
          const memberTasks = projectTasks.filter((task) => task.assigneeId === member.id);
          const openTaskCount = memberTasks.filter((task) => task.status !== "Completed").length;
          const completedTaskCount = memberTasks.filter((task) => task.status === "Completed").length;
          const assignmentInProject = !member.assignedTask || member.assignedTask === "Unassigned" || projectTasks.some((task) => task.title === member.assignedTask);
          return (
            <article className={`team-card ${member.available ? "is-available" : "is-away"}`} key={member.id}>
              <div className="team-card-person">
                <span className={`avatar team-avatar ${roleTone(member.role)}`}>{getInitials(member.name)}</span>
                <div className="team-person-info">
                  <strong>{member.name}</strong>
                  <label className="sr-only" htmlFor={`team-role-${member.id}`}>Role for {member.name}</label>
                  <select id={`team-role-${member.id}`} className="team-role-select" value={member.role} onChange={(event) => onUpdateMember(member.id, { role: event.target.value })}>
                    {TEAM_ROLES.map((teamRole) => <option key={teamRole}>{teamRole}</option>)}
                  </select>
                </div>
                <button
                  type="button"
                  className={member.available ? "availability-toggle available" : "availability-toggle"}
                  aria-pressed={member.available}
                  onClick={() => onUpdateMember(member.id, { available: !member.available })}
                >
                  <i aria-hidden="true" />
                  {member.available ? "Available" : "Away"}
                </button>
              </div>

              <div className="team-card-metrics">
                <div><span>Open tasks</span><strong>{openTaskCount}</strong></div>
                <div><span>Completed</span><strong>{completedTaskCount}</strong></div>
                <div><span>Contact</span><strong>{member.phone || "—"}</strong></div>
              </div>

              <label className="assignment-control">
                <span>Current assignment</span>
                <select value={member.assignedTask || "Unassigned"} onChange={(event) => onUpdateMember(member.id, { assignedTask: event.target.value })}>
                  <option value="Unassigned">Unassigned</option>
                  {!assignmentInProject && (
                    <option value={member.assignedTask}>{member.assignedTask} (other project)</option>
                  )}
                  {projectTasks.map((task) => <option value={task.title} key={task.id}>{task.title}</option>)}
                </select>
              </label>

              <div className="team-card-footer">
                <span className={`team-status-note ${member.available ? "available" : "away"}`}>
                  {member.available ? "Ready for site allocation" : "Temporarily unavailable"}
                </span>
                <button type="button" className="quiet-danger team-remove" onClick={() => onDeleteMember(member.id)}>
                  Remove
                </button>
              </div>
            </article>
          );
        })}
        {!visibleTeam.length && <p className="empty-state">No team members match these filters.</p>}
      </div>
    </section>
  );
}

const labDocuments = [
  { id: "striker-september", title: "Striker - September 2026", fileName: "Striker_September_2026.pdf", size: "69.5 MB" },
  { id: "solar-august", title: "Solar - August 2026", fileName: "Solar_AUG_2026.pdf", size: "12.6 MB" },
];
const whatsappUpdates = whatsappMediaIndex.map(({ Name }, index) => {
  const safeName = typeof Name === "string" ? Name : "";
  const isVideo = /\.mp4$/i.test(safeName);
  const title = safeName.replace(/^WhatsApp (?:Image|Video) /, "").replace(/\.[^.]+$/, "") || "Media item";
  return {
    id: `whatsapp-${index}`,
    name: safeName,
    title,
    category: isVideo ? "VIDEO" : "PHOTO",
    isVideo,
    path: `/assets/whatsapp-updates/${encodeURIComponent(safeName)}`,
    desc: `WhatsApp ${isVideo ? "video" : "photo"} · ${title}`,
  };
});
const projectMedia = projectMediaIndex.map((item, index) => {
  const safeName = typeof item.name === "string" ? item.name : "Project media";
  const isVideo = Boolean(item.isVideo) || /\.mp4$/i.test(safeName);
  const title = safeName.replace(/\.[^.]+$/, "") || "Project media";
  return {
    id: `project-${index}`,
    name: safeName,
    title,
    category: isVideo ? "VIDEO" : "PHOTO",
    isVideo,
    path: item.path,
    desc: `Project ${isVideo ? "video" : "photo"} · ${title}`,
  };
});

function LabView({ labFeatures, onToggleLabFeature, tasks = [], materials = [], ceilingItems = [], activeProject }) {
  const [testResults, setTestResults] = useState({});
  const [activeMediaType, setActiveMediaType] = useState("pdf");
  const [mediaSearch, setMediaSearch] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [unavailableImages, setUnavailableImages] = useState([]);

  useEffect(() => {
    setTestResults({});
    setSelectedImage(null);
    setUnavailableImages([]);
  }, [activeProject?.id]);

  useEffect(() => {
    if (!selectedImage) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelectedImage(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedImage]);

  if (!activeProject) {
    return (
      <section className="panel workspace-panel lab-empty-fallback" role="status">
        <span className="section-kicker">LAB</span>
        <h2>No project selected</h2>
        <p>Select an active project to load project diagnostics and media.</p>
      </section>
    );
  }

  const modules = [
    { id: "scheduleScan", title: "Schedule risk scan", category: "PLANNING", detail: "Flag overdue work and tasks due in the next 7 days.", testLabel: "Scan schedule" },
    { id: "inventoryPreview", title: "Inventory reorder preview", category: "MATERIALS", detail: "Find supplies at or below their configured minimum.", testLabel: "Preview low stock" },
    { id: "roomSpecCheck", title: "Room specification check", category: "CEILINGS", detail: "Summarize installation progress and lighting for this project.", testLabel: "Check room specs" },
  ];

  const computeResult = (moduleId) => {
    if (moduleId === "scheduleScan") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const weekAhead = new Date(today);
      weekAhead.setDate(weekAhead.getDate() + 7);
      const openTasks = tasks.filter((task) => task.projectId === activeProject?.id && task.status !== "Completed");

      const overdue = openTasks.filter((task) => new Date(`${task.date}T00:00:00`) < today).length;
      const dueSoon = openTasks.filter((task) => {
        const dueDate = new Date(`${task.date}T00:00:00`);
        return dueDate >= today && dueDate <= weekAhead;
      }).length;
      return `${overdue} overdue · ${dueSoon} due within 7 days (${openTasks.length} open total).`;
    }

    if (moduleId === "inventoryPreview") {
      const projectMaterials = materials.filter((material) => material.projectId === activeProject?.id);
      const lowStockItems = projectMaterials.filter((material) => Number(material.quantity ?? 0) <= Number(material.lowStockAt ?? 0));
      if (!projectMaterials.length) return "No materials are assigned to this project yet.";
      return lowStockItems.length
        ? `At or below minimum: ${lowStockItems.map((material) => `${material.name} (${material.quantity} ${material.unit})`).join(", ")}.`
        : `All ${projectMaterials.length} project materials are above reorder minimum.`;
    }

    const projectRooms = ceilingItems.filter((item) => item.projectId === activeProject?.id);
    const completedRooms = projectRooms.filter((item) => item.stage === "Completed").length;
    const warmWhiteRooms = projectRooms.filter((item) => item.colorMode === "Warm white").length;
    return projectRooms.length
      ? `${projectRooms.length} room specs · ${completedRooms} completed · ${warmWhiteRooms} warm-white lighting setups.`
      : "No room specifications are available for this project.";
  };

  const runTest = (moduleId) => {
    setTestResults((currentResults) => ({ ...currentResults, [moduleId]: computeResult(moduleId) }));
  };

  const runAllEnabled = () => {
    const nextResults = {};
    modules.filter((module) => labFeatures?.[module.id]).forEach((module) => {
      nextResults[module.id] = computeResult(module.id);
    });
    setTestResults((currentResults) => ({ ...currentResults, ...nextResults }));
  };

  const enabledCount = modules.filter((module) => labFeatures?.[module.id]).length;
  const whatsappPhotos = whatsappUpdates.filter((media) => !media.isVideo);
  const whatsappVideos = whatsappUpdates.filter((media) => media.isVideo);
  const projectPhotos = projectMedia.filter((media) => !media.isVideo);
  const projectVideos = projectMedia.filter((media) => media.isVideo);
  const allPhotos = [
    ...whatsappPhotos.map((item) => ({ ...item, source: "WHATSAPP UPDATE" })),
    ...projectPhotos.map((item) => ({ ...item, source: "PROJECT ARCHIVE" })),
  ];
  const allVideos = [
    ...whatsappVideos.map((item) => ({ ...item, source: "WHATSAPP UPDATE" })),
    ...projectVideos.map((item) => ({ ...item, source: "PROJECT ARCHIVE" })),
  ];
  const normalizedSearch = mediaSearch.trim().toLowerCase();
  const visiblePhotos = allPhotos.filter((item) => !normalizedSearch || `${item.title} ${item.name} ${item.source}`.toLowerCase().includes(normalizedSearch));
  const visibleVideos = allVideos.filter((item) => !normalizedSearch || `${item.title} ${item.name} ${item.source}`.toLowerCase().includes(normalizedSearch));

  const markImageUnavailable = (imageId) => {
    const media = [...allPhotos, ...allVideos].find((item) => item.id === imageId);
    if (import.meta.env.DEV) {
      console.error("[BuildCraft Lab] Media asset failed to load", {
        id: imageId,
        path: media?.path ?? "unknown",
        project: activeProject?.name ?? "No project",
      });
    }
    setUnavailableImages((currentImages) => (
      currentImages.includes(imageId) ? currentImages : [...currentImages, imageId]
    ));
  };

  return (
    <section className="lab-workspace">
      <div className="panel workspace-panel lab-bench-panel">
        <header className="lab-section-heading">
          <div>
            <span className="section-kicker">EXPERIMENTAL MODULES</span>
            <h2>Feature bench</h2>
            <p>Beta tools read current {activeProject.name} workspace data and run independently.</p>
          </div>
          <div className="lab-header-actions">
            <span className="lab-module-count">{enabledCount} / {modules.length} enabled</span>
            <button type="button" className="secondary-action" disabled={enabledCount === 0} onClick={runAllEnabled}>
              Run enabled
            </button>
          </div>
        </header>

        <div className="lab-module-list">
          {modules.map((module) => {
            const enabled = Boolean(labFeatures?.[module.id]);
            return (
              <article className={`lab-module ${enabled ? "enabled" : ""}`} key={module.id}>
                <div className="lab-module-copy">
                  <div className="lab-module-title-row">
                    <h3>{module.title}</h3>
                    <span className="lab-beta-tag">BETA</span>
                  </div>
                  <span className="lab-module-category">{module.category}</span>
                  <p>{module.detail}</p>
                </div>
                <div className="lab-module-controls">
                  <span className={enabled ? "lab-switch-state enabled" : "lab-switch-state"}>{enabled ? "ON" : "OFF"}</span>
                  <button className={enabled ? "lab-switch enabled" : "lab-switch"} type="button" role="switch" aria-checked={enabled} aria-label={`${enabled ? "Disable" : "Enable"} ${module.title}`} onClick={() => onToggleLabFeature?.(module.id, !enabled)}><span /></button>
                  <button className="lab-run-button" type="button" disabled={!enabled} onClick={() => runTest(module.id)}>{module.testLabel}</button>
                </div>
                {testResults[module.id] && <p className="lab-test-result" role="status"><span>TEST RESULT</span>{testResults[module.id]}</p>}
              </article>
            );
          })}
        </div>
      </div>

      <section className="lab-media-switcher" aria-label="Lab media types">
        <div className="lab-media-bar">
          <div className="lab-media-tabs" role="tablist" aria-label="Choose Lab media type">
            {[
              { id: "pdf", label: "PDF", count: labDocuments.length },
              { id: "image", label: "Images", count: allPhotos.length },
              { id: "video", label: "Videos", count: allVideos.length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeMediaType === tab.id}
                className={activeMediaType === tab.id ? "lab-media-tab active" : "lab-media-tab"}
                onClick={() => setActiveMediaType(tab.id)}
              >
                <span>{tab.label}</span>
                <strong>{tab.count}</strong>
              </button>
            ))}
          </div>

          {activeMediaType !== "pdf" && (
            <label className="lab-media-search">
              <span className="sr-only">Filter media files</span>
              <input
                type="search"
                placeholder={`Filter ${activeMediaType === "image" ? "images" : "videos"} by name or source`}
                value={mediaSearch}
                onChange={(event) => setMediaSearch(event.target.value)}
              />
            </label>
          )}
        </div>

        {activeMediaType === "pdf" && (
          <section className="panel workspace-panel lab-document-list" aria-label="Project PDF documents">
            <header className="lab-gallery-heading lab-pdf-heading">
              <div><span className="section-kicker">PDF DOCUMENTS</span><h2>Project PDFs</h2><p>{labDocuments.length} documents available for viewing and download.</p></div>
              <span className="lab-gallery-total">{labDocuments.length} PDF files</span>
            </header>
            <div className="lab-document-items">
              {labDocuments.map((document) => (
                <article className="lab-document-panel" key={document.id}>
                  <span className="lab-doc-badge" aria-hidden="true">PDF</span>
                  <div className="lab-document-copy">
                    <span className="section-kicker">PROJECT DOCUMENT</span>
                    <h3>{document.title}</h3>
                    <p>{document.fileName} · {document.size}</p>
                  </div>
                  <div className="lab-document-actions">
                    <a className="lab-document-link" href={`/${document.fileName}`} target="_blank" rel="noreferrer" aria-label={`Open ${document.title}`}>Open PDF</a>
                    <a className="lab-document-link primary" href={`/${document.fileName}`} download={document.fileName} aria-label={`Download ${document.title}`}>Download</a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeMediaType === "image" && (
          <section className="panel workspace-panel lab-gallery lab-whatsapp-gallery" aria-labelledby="whatsapp-photo-title">
            <header className="lab-gallery-heading">
              <div><span className="section-kicker">WHATSAPP &amp; ARCHIVE IMAGES</span><h2 id="whatsapp-photo-title">Site photos</h2><p>Imported WhatsApp updates and project archive photos.</p></div>
              <span className="lab-gallery-total">{visiblePhotos.length} / {allPhotos.length} images</span>
            </header>
            <div className="lab-gallery-grid">
              {visiblePhotos.length ? visiblePhotos.map((media) => (
                <button className="lab-image-card" type="button" onClick={() => setSelectedImage(media)} aria-label={`Open photo from ${media.title}`} key={media.id}>
                  <span className="lab-image-frame">
                    {unavailableImages.includes(media.id)
                      ? <span className="lab-image-placeholder"><strong>Image unavailable</strong><small>{media.name}</small></span>
                      : <img src={media.path} alt="" loading="lazy" onError={() => markImageUnavailable(media.id)} />}
                  </span>
                  <span className="lab-image-copy"><span className="lab-image-category">{media.source}</span><strong>{media.title}</strong><span>{media.name}</span></span>
                </button>
              )) : <p className="empty-state">No site photos match your filter.</p>}
            </div>
          </section>
        )}

        {activeMediaType === "video" && (
          <section className="panel workspace-panel lab-gallery lab-whatsapp-gallery" aria-labelledby="whatsapp-video-title">
            <header className="lab-gallery-heading">
              <div><span className="section-kicker">WHATSAPP &amp; ARCHIVE VIDEOS</span><h2 id="whatsapp-video-title">Site videos</h2><p>Imported WhatsApp updates and project archive videos.</p></div>
              <span className="lab-gallery-total">{visibleVideos.length} / {allVideos.length} videos</span>
            </header>
            <div className="lab-gallery-grid">
              {visibleVideos.length ? visibleVideos.map((media) => (
                <button className="lab-image-card" type="button" onClick={() => setSelectedImage(media)} aria-label={`Open video from ${media.title}`} key={media.id}>
                  <span className="lab-image-frame lab-video-frame">
                    {unavailableImages.includes(media.id)
                      ? <span className="lab-image-placeholder"><strong>Video unavailable</strong><small>{media.name}</small></span>
                      : <><video src={media.path} muted preload="metadata" aria-hidden="true" onError={() => markImageUnavailable(media.id)} /><span className="lab-video-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z" /></svg></span></>}
                  </span>
                  <span className="lab-image-copy"><span className="lab-image-category">{media.source}</span><strong>{media.title}</strong><span>{media.name}</span></span>
                </button>
              )) : <p className="empty-state">No site videos match your filter.</p>}
            </div>
          </section>
        )}
      </section>

      {selectedImage && (
        <div className="lab-lightbox" onClick={() => setSelectedImage(null)}>
          <section className="lab-lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby="lab-lightbox-title" onClick={(event) => event.stopPropagation()}>
            <button className="lab-lightbox-close" type="button" aria-label="Close image" onClick={() => setSelectedImage(null)}><span aria-hidden="true">×</span></button>
            <div className="lab-lightbox-image-frame">
              {unavailableImages.includes(selectedImage.id)
                ? <span className="lab-image-placeholder"><strong>Media unavailable</strong><small>{selectedImage.title}</small></span>
                : selectedImage.isVideo
                  ? <video src={selectedImage.path} controls autoPlay aria-label={selectedImage.title} onError={() => markImageUnavailable(selectedImage.id)} />
                  : <img src={selectedImage.path} alt={selectedImage.title} onError={() => markImageUnavailable(selectedImage.id)} />}
            </div>
            <div className="lab-lightbox-copy"><span className="lab-image-category">{selectedImage.category} · {selectedImage.source}</span><h2 id="lab-lightbox-title">{selectedImage.title}</h2><p>{selectedImage.desc}</p></div>
          </section>
        </div>
      )}
    </section>
  );
}

export function BudgetView({
  activeProject,
  materials = [],
  expenses = [],
  onUpdateProject,
  onUpdateMaterial,
  onAddExpense,
  onDeleteExpense,
  onNavigate,
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [vendor, setVendor] = useState("");
  const [notes, setNotes] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const projectMaterials = materials.filter((item) => item.projectId === activeProject?.id);
  const projectExpenses = expenses.filter((item) => item.projectId === activeProject?.id);
  const visibleExpenses = projectExpenses
    .filter((item) => categoryFilter === "All" || item.category === categoryFilter)
    .sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));

  const projectBudget = Math.max(0, Number(activeProject?.budget) || 0);
  const materialOnSiteValue = projectMaterials.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.pricePerUnit) || 0), 0);
  const materialOrderedValue = projectMaterials.reduce((sum, item) => sum + (Number(item.ordered) || 0) * (Number(item.pricePerUnit) || 0), 0);
  const expenseTotal = projectExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalSpent = materialOnSiteValue + expenseTotal;
  const remaining = projectBudget - totalSpent;
  const usedPct = projectBudget > 0 ? Math.round((totalSpent / projectBudget) * 100) : 0;
  const isOverBudget = remaining < 0;

  const categoryTotals = [
    { label: "Materials (on-site)", amount: materialOnSiteValue, tone: "lime" },
    ...EXPENSE_CATEGORIES.map((cat) => ({
      label: cat,
      amount: projectExpenses.filter((item) => item.category === cat).reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
      tone: cat === "Labor" ? "amber" : cat === "Electrical" ? "blue" : cat === "Ceiling" ? "mint" : "coral",
    })).filter((entry) => entry.amount > 0),
  ];

  const handleAdd = (event) => {
    event.preventDefault();
    if (!activeProject || !title.trim() || !Number(amount)) return;
    onAddExpense?.({
      id: createId(),
      title: title.trim(),
      category,
      amount: Math.max(0, Number(amount) || 0),
      date,
      vendor: vendor.trim(),
      notes: notes.trim(),
    });
    setTitle("");
    setAmount("");
    setVendor("");
    setNotes("");
  };

  if (!activeProject) {
    return (
      <section className="panel workspace-panel lab-empty-fallback">
        <span className="section-kicker">BUDGET &amp; COSTING</span>
        <h2>No project selected</h2>
        <p>Select or create a project to manage budgets, expenses, and quotations.</p>
      </section>
    );
  }

  return (
    <section className="budget-workspace">
      <div className="print-quote-header">
        <img src="/buildcraft-logo.svg?v=ba-lux" alt="BA" />
        <div>
          <strong>BuildCraft Tracker · Cost Quotation</strong>
          <small>{activeProject.name} ({activeProject.code}) · {activeProject.city} · Generated {formatDate(new Date().toISOString().slice(0, 10))}</small>
        </div>
      </div>

      <section className="panel workspace-panel budget-panel">
        <SectionHeading
          kicker="COST CONTROL & QUOTATION"
          title="Budget tracker"
          detail={`${activeProject.name} · materials + expenses + client quote`}
          action={(
            <button type="button" className="secondary-action no-print" onClick={() => window.print()}>
              Print quote PDF
            </button>
          )}
        />

        <div className="budget-summary-strip">
          <div className="budget-kpi-card budget-input-card">
            <span>Allocated budget</span>
            <label className="budget-inline-input">
              <span>₹</span>
              <input
                aria-label="Allocated project budget"
                type="number"
                min="0"
                step="1000"
                value={projectBudget}
                onChange={(event) => onUpdateProject?.(activeProject.id, { budget: Math.max(0, Number(event.target.value) || 0) })}
              />
            </label>
            <small>Editable per project</small>
          </div>
          <div className="budget-kpi-card">
            <span>Total spent</span>
            <strong>{formatINR(totalSpent)}</strong>
            <small>{formatINR(materialOnSiteValue)} materials · {formatINR(expenseTotal)} expenses</small>
          </div>
          <div className={`budget-kpi-card ${isOverBudget ? "is-over" : ""}`}>
            <span>{isOverBudget ? "Over budget" : "Remaining balance"}</span>
            <strong className={isOverBudget ? "budget-coral" : "budget-mint"}>{formatINR(Math.abs(remaining))}</strong>
            <small>Ordered pipeline: {formatINR(materialOrderedValue)}</small>
          </div>
          <div className="budget-kpi-card">
            <div className="schedule-progress-copy"><span>Utilization</span><strong>{usedPct}%</strong></div>
            <div className="schedule-progress-track">
              <span className={isOverBudget ? "coral" : ""} style={{ width: `${Math.min(100, usedPct)}%` }} />
            </div>
            <small>{isOverBudget ? "Review expenses or increase budget" : "Within target allocation"}</small>
          </div>
        </div>

        <div className="budget-breakdown-grid">
          <div className="budget-card-box">
            <div className="budget-box-head">
              <span className="section-kicker">SPEND BY CATEGORY</span>
              <strong>{formatINR(totalSpent)}</strong>
            </div>
            <div className="budget-category-bars">
              {categoryTotals.map((entry) => {
                const pct = totalSpent > 0 ? Math.round((entry.amount / totalSpent) * 100) : 0;
                return (
                  <div className="budget-bar-row" key={entry.label}>
                    <div><span>{entry.label}</span><strong>{formatINR(entry.amount)} <b>({pct}%)</b></strong></div>
                    <div className="module-track"><span className={entry.tone} style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
              {totalSpent === 0 && <p className="empty-state">No costs recorded yet.</p>}
            </div>
          </div>

          <div className="budget-card-box">
            <div className="budget-box-head">
              <span className="section-kicker">MATERIAL COST LEDGER</span>
              {onNavigate && (
                <button type="button" className="overview-section-link no-print" onClick={() => onNavigate("Materials")}>
                  Edit inventory →
                </button>
              )}
            </div>
            {projectMaterials.length ? (
              <div className="budget-material-list">
                {projectMaterials.map((item) => {
                  const rowTotal = (Number(item.quantity) || 0) * (Number(item.pricePerUnit) || 0);
                  return (
                    <div className="budget-material-row" key={item.id}>
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.quantity} {item.unit} ×</small>
                      </div>
                      <label className="budget-unit-price">
                        <span>₹</span>
                        <input
                          aria-label={`${item.name} unit price`}
                          type="number"
                          min="0"
                          value={item.pricePerUnit ?? 0}
                          onChange={(event) => onUpdateMaterial?.(item.id, { pricePerUnit: Math.max(0, Number(event.target.value) || 0) })}
                        />
                      </label>
                      <strong>{formatINR(rowTotal)}</strong>
                    </div>
                  );
                })}
              </div>
            ) : <p className="empty-state">No materials tracked for this project yet.</p>}
          </div>
        </div>
      </section>

      <section className="panel workspace-panel budget-panel">
        <SectionHeading
          kicker="EXPENSE LOG"
          title="Project expenses"
          detail={`${projectExpenses.length} entr${projectExpenses.length === 1 ? "y" : "ies"} · ${formatINR(expenseTotal)} total`}
          action={(
            <div className="view-toggle no-print" role="group" aria-label="Filter expenses by category">
              {["All", ...EXPENSE_CATEGORIES.slice(0, 4)].map((cat) => (
                <button type="button" key={cat} className={categoryFilter === cat ? "active" : ""} onClick={() => setCategoryFilter(cat)}>
                  {cat}
                </button>
              ))}
            </div>
          )}
        />

        <form className="inline-add-form budget-add-form no-print" onSubmit={handleAdd}>
          <input aria-label="Expense description" placeholder="Expense (e.g. POP labor advance)" value={title} onChange={(event) => setTitle(event.target.value)} required />
          <select aria-label="Expense category" value={category} onChange={(event) => setCategory(event.target.value)}>
            {EXPENSE_CATEGORIES.map((cat) => <option key={cat}>{cat}</option>)}
          </select>
          <input aria-label="Expense amount in INR" type="number" min="1" placeholder="Amount (₹)" value={amount} onChange={(event) => setAmount(event.target.value)} required />
          <input aria-label="Expense date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          <input aria-label="Vendor or payee" placeholder="Vendor / contractor" value={vendor} onChange={(event) => setVendor(event.target.value)} />
          <input aria-label="Notes" placeholder="Notes (optional)" value={notes} onChange={(event) => setNotes(event.target.value)} />
          <button type="submit" className="primary-action">Add expense <span>+</span></button>
        </form>

        <div className="budget-expense-list">
          {visibleExpenses.length ? visibleExpenses.map((expense) => (
            <article className="budget-expense-row" key={expense.id}>
              <div className="budget-expense-main">
                <div className="budget-expense-title">
                  <strong>{expense.title}</strong>
                  <span className="zone-tag">{expense.category}</span>
                </div>
                <small>{formatDate(expense.date)}{expense.vendor ? ` · ${expense.vendor}` : ""}{expense.notes ? ` · ${expense.notes}` : ""}</small>
              </div>
              <strong className="budget-expense-amount">{formatINR(expense.amount)}</strong>
              <button type="button" className="quiet-danger no-print" onClick={() => onDeleteExpense?.(expense.id)} aria-label={`Delete ${expense.title}`}>
                Delete
              </button>
            </article>
          )) : <p className="empty-state">No expenses match this filter yet.</p>}
        </div>
      </section>
    </section>
  );
}

export default function WorkspaceViews(props) {
  switch (props.activeTab) {
    case "Overview": return <OverviewView {...props} />;
    case "Projects": return <ProjectsView {...props} />;
    case "Schedule": return <ScheduleView {...props} />;
    case "Materials": return <MaterialsView {...props} />;
    case "Ceilings": return <CeilingsView {...props} />;
    case "Budget": return <BudgetView {...props} />;
    case "Team": return <TeamView {...props} />;
    case "Lab": return <LabView {...props} />;
    default: return null;
  }
}