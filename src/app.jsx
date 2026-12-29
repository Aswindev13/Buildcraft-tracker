import { Component, useEffect, useState } from "react";
import "./app.css";
import Login from "./components/Login.jsx";
import BrandLogo from "./components/BrandLogo.jsx";
import ProfileAvatar, { ProfileAvatarPicker } from "./components/ProfileAvatar.jsx";
import WorkspaceViews from "./components/WorkspaceViews.jsx";

class WorkspaceErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error("[BuildCraft Lab] Workspace render failed", error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="panel lab-error-fallback" role="alert">
          <span className="section-kicker">WORKSPACE RECOVERY</span>
          <h2>Unable to render this workspace view</h2>
          <p>Your project data is safe. Reload the view or select another project.</p>
          <button type="button" className="secondary-action" onClick={() => this.setState({ hasError: false })}>Try again</button>
        </section>
      );
    }
    return this.props.children;
  }
}

const navigation = [
  { label: "Overview", icon: "overview" },
  { label: "Projects", icon: "projects" },
  { label: "Schedule", icon: "schedule" },
  { label: "Materials", icon: "ceilings" },
  { label: "Ceilings", icon: "ceilings" },
  { label: "Budget", icon: "budget" },
  { label: "Team", icon: "team" },
  { label: "Lab", icon: "lab" },
];

function dateAfter(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const savedValue = window.localStorage.getItem(key);
      return savedValue ? JSON.parse(savedValue) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
  }, [key, value]);

  return [value, setValue];
}

const initialProjects = [
  { id: "willow", name: "Willow Residence", code: "WR-2025-014", city: "Chennai", progress: 68, budget: 350000 },
  { id: "palm", name: "Palm Grove Villa", code: "PG-2025-021", city: "Coimbatore", progress: 43, budget: 280000 },
  { id: "marina", name: "Marina Heights", code: "MH-2025-006", city: "Chennai", progress: 82, budget: 420000 },
  { id: "lakeview", name: "Lakeview Duplex", code: "LD-2025-033", city: "Bengaluru", progress: 24, budget: 310000 },
];

const initialExpenses = [
  { id: "exp-pop-labor", projectId: "willow", title: "POP framing & boarding labor advance", category: "Labor", amount: 32000, date: dateAfter(-3), vendor: "Suresh Kumar", notes: "Stage 1 framing" },
  { id: "exp-wiring", projectId: "willow", title: "Concealed conduit & junction boxes", category: "Electrical", amount: 14500, date: dateAfter(-1), vendor: "Meena Devi", notes: "Living & dining zones" },
  { id: "exp-transport", projectId: "willow", title: "Site delivery & unloading transport", category: "Transport", amount: 4800, date: dateAfter(0), vendor: "Chennai Logistics", notes: "Gypsum & GI load" },
];

const initialTasks = [
  { id: "task-frame", projectId: "willow", title: "Living room ceiling frame inspection", date: dateAfter(2), status: "Pending", assigneeId: "member-arun", priority: "High", zone: "Living room", prerequisiteId: "", milestone: true, subtasks: [{ id: "sub-frame-1", title: "Check perimeter alignment", completed: true }, { id: "sub-frame-2", title: "Verify suspension points", completed: false }] },
  { id: "task-drivers", projectId: "willow", title: "LED driver delivery and testing", date: dateAfter(4), status: "In Progress", assigneeId: "member-meena", priority: "Medium", zone: "Living room", prerequisiteId: "task-frame", milestone: false, subtasks: [{ id: "sub-driver-1", title: "Match driver ratings", completed: true }, { id: "sub-driver-2", title: "Load test all units", completed: false }] },
  { id: "task-dining", projectId: "willow", title: "Dining cove lighting installation", date: dateAfter(7), status: "Pending", assigneeId: "member-suresh", priority: "High", zone: "Dining", prerequisiteId: "task-drivers", milestone: true, subtasks: [{ id: "sub-dining-1", title: "Mark cove channels", completed: false }, { id: "sub-dining-2", title: "Install LED profiles", completed: false }] },
  { id: "task-handover", projectId: "willow", title: "Electrical rough-in review", date: dateAfter(10), status: "Completed", assigneeId: "member-karthik", priority: "Medium", zone: "Electrical", prerequisiteId: "task-dining", milestone: true, subtasks: [{ id: "sub-handover-1", title: "Review circuit labels", completed: true }, { id: "sub-handover-2", title: "Close inspection checklist", completed: true }] },
];

const initialMaterials = [
  { id: "mat-gypsum", projectId: "willow", name: "Gypsum boards", category: "Ceiling", quantity: 28, ordered: 10, allocated: 12, onSite: 28, lowStockAt: 10, wastageBuffer: true, wastagePercent: 5, unit: "sheets", pricePerUnit: 420, zone: "Living room", vendor: "Buildwell Supply", poNumber: "PO-2401", expectedArrival: "2027-01-03", deliveredQuantity: 28, specNotes: "12.5 mm, frame-rated", milestoneId: "task-frame", status: "Ready", imageUrl: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=160&q=80" },
  { id: "mat-pop", projectId: "willow", name: "POP bags", category: "Ceiling", quantity: 16, ordered: 8, allocated: 10, onSite: 16, lowStockAt: 8, wastageBuffer: true, wastagePercent: 8, unit: "bags", pricePerUnit: 350, zone: "Dining", vendor: "Interior Pro", poNumber: "PO-2408", expectedArrival: "2027-01-05", deliveredQuantity: 16, specNotes: "Fine grade POP", milestoneId: "task-dining", status: "Ready", imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=160&q=80" },
  { id: "mat-gi", projectId: "willow", name: "GI channels", category: "Ceiling", quantity: 38, ordered: 12, allocated: 20, onSite: 38, lowStockAt: 15, wastageBuffer: false, wastagePercent: 5, unit: "lengths", pricePerUnit: 340, zone: "Living room", vendor: "Metro Metals", poNumber: "PO-2412", expectedArrival: "2026-12-31", deliveredQuantity: 38, specNotes: "0.9 mm frame rated", milestoneId: "task-frame", status: "Ready", imageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=160&q=80" },
  { id: "mat-led", projectId: "willow", name: "LED strips", category: "Electrical", quantity: 9, ordered: 12, allocated: 8, onSite: 9, lowStockAt: 10, wastageBuffer: true, wastagePercent: 10, unit: "rolls", pricePerUnit: 850, zone: "Living room", vendor: "Lumina Systems", poNumber: "PO-2504", expectedArrival: "2027-01-02", deliveredQuantity: 6, specNotes: "3000K warm white, 12W/m", milestoneId: "task-drivers", status: "Ordered", imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=160&q=80" },
  { id: "mat-cob", projectId: "willow", name: "COB drivers", category: "Electrical", quantity: 4, ordered: 6, allocated: 5, onSite: 4, lowStockAt: 5, wastageBuffer: true, wastagePercent: 10, unit: "units", pricePerUnit: 480, zone: "Dining", vendor: "Lumina Systems", poNumber: "PO-2505", expectedArrival: "2027-01-02", deliveredQuantity: 2, specNotes: "24V DC, constant voltage", milestoneId: "task-drivers", status: "Partial", imageUrl: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=160&q=80" },
  { id: "mat-wire", projectId: "willow", name: "Electrical wiring", category: "Electrical", quantity: 120, ordered: 30, allocated: 90, onSite: 120, lowStockAt: 40, wastageBuffer: false, wastagePercent: 5, unit: "m", pricePerUnit: 24, zone: "Electrical", vendor: "Chennai Cables", poNumber: "PO-2509", expectedArrival: "2027-01-01", deliveredQuantity: 120, specNotes: "1.5 sq mm FRLS copper", milestoneId: "task-handover", status: "Ready", imageUrl: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=160&q=80" },
];

const initialCeilingItems = [
  { id: "ceil-living", projectId: "willow", room: "Living room", ceilingType: "Tray Ceiling", lightingType: "Indirect LED Strip Lights", colorMode: "Warm white", wattage: 12, fixtureCount: 8, finish: "Smooth matte", stage: "Putty/Paint" },
  { id: "ceil-bedroom", projectId: "willow", room: "Master bedroom", ceilingType: "Cove Ceiling", lightingType: "Recessed COB Spotlights", colorMode: "Warm white", wattage: 7, fixtureCount: 6, finish: "Satin white", stage: "Boarding" },
  { id: "ceil-dining", projectId: "willow", room: "Dining & kitchen", ceilingType: "POP False Ceiling", lightingType: "Chandeliers / Pendant Lights", colorMode: "Warm white", wattage: 24, fixtureCount: 1, finish: "Woodgrain", stage: "Framing" },
];

const initialTeam = [
  { id: "member-arun", name: "Arun Raj", role: "Site Engineer", assignedTask: "Living room ceiling frame inspection", available: true },
  { id: "member-suresh", name: "Suresh Kumar", role: "POP Contractor", assignedTask: "Dining cove lighting installation", available: true },
  { id: "member-meena", name: "Meena Devi", role: "Electrician", assignedTask: "LED driver delivery and testing", available: false },
  { id: "member-karthik", name: "Karthik S", role: "Supervisor", assignedTask: "Electrical rough-in review", available: true },
];

const iconPaths = {
  overview: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  projects: "M3 7.5h7l2 2H21v10H3z M3 7.5V5h7l2 2",
  schedule: "M5 4v3m14-3v3M4 8h16v12H4z M8 12h3m2 0h3m-8 4h3",
  materials: "M4 7 12 3l8 4v10l-8 4-8-4z M4 7l8 4 8-4m-8 4v10",
  ceilings: "M3 6h18M5 6v13h14V6m-10 4h6m-6 4h6",
  budget: "M6 4h12M6 9h12M6 13h5a4 4 0 0 0 0-8m0 8 7 7",
  team: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m6-7a4 4 0 0 1 0 7m2 4h1a4 4 0 0 1 3 2v2",
  lab: "M9 3h6m-5 0v6l-5.8 9.2A1.8 1.8 0 0 0 5.7 21h12.6a1.8 1.8 0 0 0 1.5-2.8L14 9V3m-7 12h10",
};

function Icon({ name, className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = usePersistentState("buildcraft.activeTab", "Schedule");
  const [projects, setProjects] = usePersistentState("buildcraft.projects", initialProjects);
  const [storedProjectId, setStoredProjectId] = usePersistentState("buildcraft.currentProject", "willow");
  const [tasks, setTasks] = usePersistentState("buildcraft.schedule", initialTasks);
  const [materials, setMaterials] = usePersistentState("buildcraft.materials", initialMaterials);
  const [ceilingItems, setCeilingItems] = usePersistentState("buildcraft.ceilings", initialCeilingItems);
  const [expenses, setExpenses] = usePersistentState("buildcraft.expenses", initialExpenses);
  const [team, setTeam] = usePersistentState("buildcraft.team", initialTeam);
  const [labFeatures, setLabFeatures] = usePersistentState("buildcraft.labFeatures", {});
  const [profileAvatar, setProfileAvatar] = usePersistentState("buildcraft.profileAvatar", "emerald-lime");
  const [profileCustomImage, setProfileCustomImage] = usePersistentState("buildcraft.profileCustomImage", "");
  const [profileName, setProfileName] = usePersistentState("buildcraft.profileName", "Aswin M");
  const [profileRole, setProfileRole] = usePersistentState("buildcraft.profileRole", "Project manager");
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const activeProject = projects.find((project) => project.id === storedProjectId) ?? projects[0] ?? null;
  const activeProjectId = activeProject?.id ?? "";

  const addProject = (project) => {
    setProjects((currentProjects) => [...currentProjects, project]);
    setStoredProjectId(project.id);
  };

  const deleteProject = (projectId) => {
    if (projects.length <= 1) return;
    const remainingProjects = projects.filter((project) => project.id !== projectId);
    setProjects(remainingProjects);
    if (projectId === activeProjectId) setStoredProjectId(remainingProjects[0].id);
    setTasks((currentTasks) => currentTasks.filter((task) => task.projectId !== projectId));
    setCeilingItems((currentItems) => currentItems.filter((item) => item.projectId !== projectId));
    setExpenses((currentExpenses) => currentExpenses.filter((item) => item.projectId !== projectId));
  };

  const updateProject = (projectId, changes) => setProjects((currentProjects) => currentProjects.map((project) => project.id === projectId ? { ...project, ...changes } : project));
  const addExpense = (expense) => setExpenses((currentExpenses) => [...currentExpenses, { ...expense, projectId: activeProjectId }]);
  const deleteExpense = (expenseId) => setExpenses((currentExpenses) => currentExpenses.filter((expense) => expense.id !== expenseId));

  const exportBackup = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activeTab,
      currentProject: activeProjectId,
      projects,
      tasks,
      materials,
      ceilingItems,
      expenses,
      team,
      labFeatures,
      profileName,
      profileRole,
      profileAvatar,
      profileCustomImage,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `buildcraft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const importBackup = (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || !Array.isArray(parsed.projects)) return false;
      setProjects(parsed.projects);
      if (parsed.currentProject) setStoredProjectId(parsed.currentProject);
      if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
      if (Array.isArray(parsed.materials)) setMaterials(parsed.materials);
      if (Array.isArray(parsed.ceilingItems)) setCeilingItems(parsed.ceilingItems);
      if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses);
      if (Array.isArray(parsed.team)) setTeam(parsed.team);
      if (parsed.labFeatures && typeof parsed.labFeatures === "object") setLabFeatures(parsed.labFeatures);
      if (typeof parsed.profileName === "string") setProfileName(parsed.profileName);
      if (typeof parsed.profileRole === "string") setProfileRole(parsed.profileRole);
      if (typeof parsed.profileAvatar === "string") setProfileAvatar(parsed.profileAvatar);
      if (typeof parsed.profileCustomImage === "string") setProfileCustomImage(parsed.profileCustomImage);
      return true;
    } catch {
      return false;
    }
  };

  const resetDemoData = () => {
    setProjects(initialProjects);
    setStoredProjectId("willow");
    setTasks(initialTasks);
    setMaterials(initialMaterials);
    setCeilingItems(initialCeilingItems);
    setExpenses(initialExpenses);
    setTeam(initialTeam);
    setLabFeatures({});
    setProfileName("Aswin M");
    setProfileRole("Project manager");
    setProfileAvatar("emerald-lime");
    setProfileCustomImage("");
  };

  const addTask = (task) => setTasks((currentTasks) => [...currentTasks, { ...task, projectId: activeProjectId }]);
  const updateTask = (taskId, changes) => setTasks((currentTasks) => currentTasks.map((task) => task.id === taskId ? { ...task, ...changes } : task));
  const deleteTask = (taskId) => setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
  const restoreTask = (task) => setTasks((currentTasks) => currentTasks.some((currentTask) => currentTask.id === task.id) ? currentTasks : [...currentTasks, task]);
  const exportReport = () => {
    if (activeTab === "Materials") {
      const headers = ["Project", "Code", "Item", "Category", "Zone", "On-site", "Ordered", "Allocated", "Reorder threshold", "Wastage buffer", "Wastage %", "Vendor", "PO number", "Expected arrival", "Delivered", "Spec notes", "Milestone", "Status"];
      const projectMaterials = materials.filter((material) => material.projectId === activeProjectId);
      const rows = projectMaterials.map((material) => {
        const milestone = tasks.find((task) => task.id === material.milestoneId);
        return [activeProject?.name ?? "", activeProject?.code ?? "", material.name, material.category, material.zone ?? "", material.quantity, material.ordered ?? 0, material.allocated ?? 0, material.lowStockAt, material.wastageBuffer ? "On" : "Off", material.wastagePercent ?? 0, material.vendor ?? "", material.poNumber ?? "", material.expectedArrival ?? "", material.deliveredQuantity ?? 0, material.specNotes ?? "", milestone?.title ?? "", material.status ?? ""];
      });
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${activeProject?.code ?? "project"}-materials-report.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (activeTab === "Overview") {
      const stages = ["Planning", "Framing", "Boarding", "Putty/Paint", "Wiring", "Light Installation", "Completed"];
      const projectTasks = tasks.filter((task) => task.projectId === activeProjectId);
      const projectMaterials = materials.filter((material) => material.projectId === activeProjectId);
      const projectCeilings = ceilingItems.filter((item) => item.projectId === activeProjectId);
      const lowStock = projectMaterials.filter((material) => Number(material.quantity ?? 0) <= Number(material.lowStockAt ?? 0)).length;
      const openTasks = projectTasks.filter((task) => task.status !== "Completed");
      const todayKey = new Date().toISOString().slice(0, 10);
      const overdueTasks = openTasks.filter((task) => Boolean(task.date) && task.date < todayKey).length;
      const ceilingAvg = projectCeilings.length
        ? Math.round(projectCeilings.reduce((sum, item) => sum + Math.max(0, stages.indexOf(item.stage)), 0) / projectCeilings.length / (stages.length - 1) * 100)
        : 0;
      const headers = ["Section", "Item", "Status / Metric", "Details"];
      const rows = [
        ["Project", activeProject?.name ?? "No project", `${activeProject?.progress ?? 0}%`, `${activeProject?.code ?? ""} · ${activeProject?.city ?? ""}`],
        ["Summary", "Ceiling progress", `${ceilingAvg}%`, `${projectCeilings.length} rooms tracked`],
        ["Summary", "Low-stock materials", String(lowStock), `${projectMaterials.length} total items in project`],
        ["Summary", "Open tasks", String(openTasks.length), `${overdueTasks} overdue`],
        ["Summary", "Team available", `${team.filter((member) => member.available).length}/${team.length}`, "Workspace directory"],
        ...openTasks.map((task) => ["Milestone", task.title, task.status, `Due ${task.date} · ${task.priority ?? "Medium"}`]),
      ];
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${activeProject?.code ?? "workspace"}-overview-report.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (activeTab === "Projects") {
      const headers = ["Project", "Code", "City", "Progress %", "Status", "Tasks", "Ceiling rooms", "Current project"];
      const rows = projects.map((project) => {
        const taskCount = tasks.filter((task) => task.projectId === project.id).length;
        const ceilingCount = ceilingItems.filter((item) => item.projectId === project.id).length;
        return [project.name, project.code, project.city, project.progress, project.progress === 100 ? "Completed" : "In progress", taskCount, ceilingCount, project.id === activeProjectId ? "Yes" : "No"];
      });
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "buildcraft-projects-report.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (activeTab === "Lab") {
      const todayKey = new Date().toISOString().slice(0, 10);
      const weekAhead = new Date(`${todayKey}T12:00:00`);
      weekAhead.setDate(weekAhead.getDate() + 7);
      const weekAheadKey = weekAhead.toISOString().slice(0, 10);
      const projectTasks = tasks.filter((task) => task.projectId === activeProjectId && task.status !== "Completed");
      const overdue = projectTasks.filter((task) => Boolean(task.date) && task.date < todayKey).length;
      const dueSoon = projectTasks.filter((task) => Boolean(task.date) && task.date >= todayKey && task.date <= weekAheadKey).length;
      const projectMaterials = materials.filter((material) => material.projectId === activeProjectId);
      const lowStock = projectMaterials.filter((material) => Number(material.quantity ?? 0) <= Number(material.lowStockAt ?? 0)).length;
      const projectRooms = ceilingItems.filter((item) => item.projectId === activeProjectId);
      const completedRooms = projectRooms.filter((item) => item.stage === "Completed").length;
      const headers = ["Module", "Category", "Enabled", "Snapshot result"];
      const rows = [
        ["Schedule risk scan", "PLANNING", labFeatures?.scheduleScan ? "ON" : "OFF", `${overdue} overdue · ${dueSoon} due within 7 days`],
        ["Inventory reorder preview", "MATERIALS", labFeatures?.inventoryPreview ? "ON" : "OFF", `${lowStock} low-stock of ${projectMaterials.length} items`],
        ["Room specification check", "CEILINGS", labFeatures?.roomSpecCheck ? "ON" : "OFF", `${projectRooms.length} room specs · ${completedRooms} completed`],
      ];
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${activeProject?.code ?? "workspace"}-lab-diagnostics.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (activeTab === "Team") {
      const headers = ["Name", "Role", "Availability", "Phone", "Current assignment", "Project open tasks", "Project completed tasks"];
      const projectTasks = tasks.filter((task) => task.projectId === activeProjectId);
      const rows = team.map((member) => {
        const assigned = projectTasks.filter((task) => task.assigneeId === member.id);
        const openCount = assigned.filter((task) => task.status !== "Completed").length;
        const doneCount = assigned.filter((task) => task.status === "Completed").length;
        return [member.name, member.role, member.available ? "Available" : "Away", member.phone ?? "", member.assignedTask ?? "Unassigned", openCount, doneCount];
      });
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "buildcraft-team-report.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (activeTab === "Budget") {
      const projectMaterials = materials.filter((material) => material.projectId === activeProjectId);
      const projectExpenses = expenses.filter((expense) => expense.projectId === activeProjectId);
      const headers = ["Type", "Item", "Category", "Date", "Qty / Unit", "Rate (INR)", "Amount (INR)", "Vendor / Notes"];
      const rows = [
        ["Budget", activeProject?.name ?? "Project", "Allocation", new Date().toISOString().slice(0, 10), "—", "—", Number(activeProject?.budget) || 0, activeProject?.code ?? ""],
        ...projectMaterials.map((item) => ["Material", item.name, item.category, item.expectedArrival ?? "", `${item.quantity} ${item.unit}`, Number(item.pricePerUnit) || 0, (Number(item.quantity) || 0) * (Number(item.pricePerUnit) || 0), item.vendor ?? ""]),
        ...projectExpenses.map((item) => ["Expense", item.title, item.category, item.date ?? "", "—", "—", Number(item.amount) || 0, `${item.vendor ?? ""} ${item.notes ?? ""}`.trim()]),
      ];
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${activeProject?.code ?? "project"}-budget-report.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    if (activeTab === "Ceilings") {
      const stages = ["Planning", "Framing", "Boarding", "Putty/Paint", "Wiring", "Light Installation", "Completed"];
      const headers = ["Project", "Code", "Room", "Ceiling type", "Lighting type", "Color mode", "Wattage (W)", "Fixtures", "Total load (W)", "Finish", "Stage", "Progress %"];
      const projectCeilings = ceilingItems.filter((item) => item.projectId === activeProjectId);
      const rows = projectCeilings.map((item) => {
        const progressPct = Math.round((Math.max(0, stages.indexOf(item.stage)) / (stages.length - 1)) * 100);
        const totalWatts = (Number(item.wattage) || 0) * (Number(item.fixtureCount) || 0);
        return [activeProject?.name ?? "", activeProject?.code ?? "", item.room, item.ceilingType, item.lightingType, item.colorMode, item.wattage, item.fixtureCount, totalWatts, item.finish, item.stage, progressPct];
      });
      const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${activeProject?.code ?? "project"}-ceilings-report.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      return;
    }

    const headers = ["Project", "Code", "City", "Task", "Due date", "Status", "Assignee", "Priority", "Zone/Room", "Milestone", "Prerequisite", "Subtasks"];
    const projectTasks = tasks.filter((task) => task.projectId === activeProjectId);
    const rows = projectTasks.map((task) => {
      const assignee = team.find((member) => member.id === task.assigneeId)?.name ?? "Unassigned";
      const prerequisite = projectTasks.find((item) => item.id === task.prerequisiteId)?.title ?? "";
      const subtasks = (task.subtasks ?? []).map((subtask) => `${subtask.completed ? "[x]" : "[ ]"} ${subtask.title}`).join(" | ");
      return [activeProject?.name ?? "", activeProject?.code ?? "", activeProject?.city ?? "", task.title, task.date, task.status, assignee, task.priority ?? "Medium", task.zone ?? "", task.milestone ? "Yes" : "No", prerequisite, subtasks];
    });
    const escapeCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeProject?.code ?? "project"}-schedule-report.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };
  const addMaterial = (material) => setMaterials((currentMaterials) => [...currentMaterials, { ...material, projectId: activeProjectId }]);
  const updateMaterial = (materialId, changes) => setMaterials((currentMaterials) => currentMaterials.map((material) => material.id === materialId ? { ...material, ...changes } : material));
  const updateMaterialQuantity = (materialId, quantity) => updateMaterial(materialId, { quantity });
  const deleteMaterial = (materialId) => setMaterials((currentMaterials) => currentMaterials.filter((material) => material.id !== materialId));
  const restoreMaterial = (material) => setMaterials((currentMaterials) => currentMaterials.some((currentMaterial) => currentMaterial.id === material.id) ? currentMaterials : [...currentMaterials, material]);
  const addCeilingItem = (item) => setCeilingItems((currentItems) => [...currentItems, { ...item, projectId: activeProjectId }]);
  const updateCeilingItem = (itemId, changes) => setCeilingItems((currentItems) => currentItems.map((item) => item.id === itemId ? { ...item, ...changes } : item));
  const deleteCeilingItem = (itemId) => setCeilingItems((currentItems) => currentItems.filter((item) => item.id !== itemId));
  const addTeamMember = (member) => setTeam((currentTeam) => [...currentTeam, member]);
  const updateTeamMember = (memberId, changes) => setTeam((currentTeam) => currentTeam.map((member) => member.id === memberId ? { ...member, ...changes } : member));
  const deleteTeamMember = (memberId) => setTeam((currentTeam) => currentTeam.filter((member) => member.id !== memberId));
  const toggleLabFeature = (featureId, enabled) => setLabFeatures((currentFeatures) => ({ ...currentFeatures, [featureId]: enabled }));

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  const pageDetails = {
    Overview: "Project health, upcoming milestones, and quick status updates.",
    Projects: "Manage project records, completion, and your current workspace.",
    Schedule: "Plan project tasks, due dates, and installation milestones.",
    Materials: "Track ceiling and electrical inventory with low-stock alerts.",
    Ceilings: "Manage room finishes, POP systems, 3D room design, and BOQ estimator.",
    Budget: "Track project budgets, material costs, site expenses, and client quotes.",
    Team: "Assign site work and keep team availability up to date.",
    Lab: "Experimental tools and beta features.",
  };
  const todayLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
  const todayIso = new Date().toISOString().slice(0, 10);
  const deliveryAlerts = materials
    .filter((material) => material.projectId === activeProjectId && material.expectedArrival)
    .map((material) => ({ ...material, overdue: material.expectedArrival < todayIso && (material.deliveredQuantity ?? 0) < (material.ordered ?? material.quantity) }))
    .filter((material) => material.overdue || (material.expectedArrival >= todayIso && (new Date(`${material.expectedArrival}T12:00:00`) - new Date(`${todayIso}T12:00:00`)) / 86400000 <= 7));
  const lowStockAlerts = materials.filter((material) => material.projectId === activeProjectId && Number(material.quantity ?? 0) <= Number(material.lowStockAt ?? 0));
  const overdueTaskAlerts = tasks.filter((task) => task.projectId === activeProjectId && task.status !== "Completed" && Boolean(task.date) && task.date < todayIso);
  const totalAlertCount = deliveryAlerts.length + lowStockAlerts.length + overdueTaskAlerts.length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const displayName = (profileName || "Aswin M").trim() || "Aswin M";
  const displayRole = (profileRole || "Project manager").trim() || "Project manager";
  const firstName = displayName.split(/\s+/)[0];

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" aria-label="BuildCraft Tracker overview">
          <span className="brand-mark"><BrandLogo /></span>
          <span>Build<span className="brand-light">Craft</span><small>PROJECT TRACKER</small></span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button className={activeTab === item.label ? "nav-link active" : "nav-link"} type="button" aria-current={activeTab === item.label ? "page" : undefined} onClick={() => setActiveTab(item.label)} key={item.label}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.label === "Projects" && <span className="nav-count">{projects.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <label className="sidebar-label project-label" htmlFor="current-project-select">CURRENT PROJECT</label>
        <div className="current-project current-project-picker">
          <span className="project-dot" />
          <select id="current-project-select" value={activeProjectId} onChange={(event) => setStoredProjectId(event.target.value)} aria-label="Select current project">
            {projects.map((project) => <option value={project.id} key={project.id}>{project.name} · {project.code} · {project.city}</option>)}
          </select>
          <span className="chevron">⌄</span>
        </div>
        <div className="sidebar-progress" id="schedule">
          <div className="sidebar-progress-heading"><span>PROJECT HEALTH</span><span>{activeProject?.progress ?? 0}%</span></div>
          <div className="mini-progress"><span style={{ width: `${activeProject?.progress ?? 0}%` }} /></div>
          <p>{activeProject?.progress === 100 ? "Completed" : "On track"} <i /> {activeProject?.code ?? "No project"}</p>
        </div>
        <button className="sidebar-user" id="team" type="button" onClick={() => setAvatarPickerOpen(true)} title="Edit profile & icon">
          <ProfileAvatar avatarId={profileAvatar} customImage={profileCustomImage} small label={displayName} />
          <span className="sidebar-user-copy"><strong>{displayName}</strong><small>{displayRole}</small></span>
          <span className="user-menu" aria-hidden="true">✎</span>
        </button>
      </aside>

      <main className="dashboard-main" id="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>{activeTab}</span><b>/</b><strong>{activeProject?.name ?? "No project selected"}</strong></div>
          <div className="topbar-actions">
            <span className="live-status"><i /> All systems normal</span>
            <button className="icon-button notification-button" type="button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h4" /></svg>
              {totalAlertCount > 0 && <i />}
            </button>
            {notificationsOpen && (
              <div className="delivery-notifications" role="dialog" aria-label="Workspace alerts">
                <div className="delivery-notifications-heading"><strong>Alerts</strong><span>{totalAlertCount}</span></div>
                {totalAlertCount > 0 ? (
                  <>
                    {overdueTaskAlerts.map((task) => (
                      <button type="button" key={`task-${task.id}`} className="delivery-alert overdue" onClick={() => { setActiveTab("Schedule"); setNotificationsOpen(false); }}>
                        <span>Overdue task</span>
                        <strong>{task.title}</strong>
                        <small>{formatDate(task.date)} · {task.zone || "General"}</small>
                      </button>
                    ))}
                    {lowStockAlerts.map((material) => (
                      <button type="button" key={`low-${material.id}`} className="delivery-alert warn" onClick={() => { setActiveTab("Materials"); setNotificationsOpen(false); }}>
                        <span>Low stock</span>
                        <strong>{material.name}</strong>
                        <small>{material.quantity} {material.unit} left (min {material.lowStockAt})</small>
                      </button>
                    ))}
                    {deliveryAlerts.map((material) => (
                      <button type="button" key={`del-${material.id}`} className={material.overdue ? "delivery-alert overdue" : "delivery-alert"} onClick={() => { setActiveTab("Materials"); setNotificationsOpen(false); }}>
                        <span>{material.overdue ? "Overdue delivery" : "Upcoming delivery"}</span>
                        <strong>{material.name}</strong>
                        <small>{formatDate(material.expectedArrival)} · PO {material.poNumber || "—"}</small>
                      </button>
                    ))}
                  </>
                ) : <p>All clear — no alerts</p>}
              </div>
            )}
            <button className="header-profile header-profile-button" type="button" onClick={() => setAvatarPickerOpen(true)} aria-label="Edit profile and icon">
              <ProfileAvatar avatarId={profileAvatar} customImage={profileCustomImage} label={displayName} />
              <span className="header-profile-name">{displayName}</span>
              <b>⌄</b>
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {todayLabel.toUpperCase()}</div>
              <h1>{activeTab === "Overview" ? <>{greeting}, {firstName}<span>.</span></> : activeTab}</h1>
              <p>{pageDetails[activeTab] ?? pageDetails.Overview}</p>
            </div>
            <button className="export-button" type="button" onClick={exportReport}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4" /></svg>
              Export report
            </button>
          </section>

          <WorkspaceErrorBoundary>
            <WorkspaceViews
              activeTab={activeTab}
              projects={projects}
              activeProject={activeProject}
              activeProjectId={activeProjectId}
              tasks={tasks}
              materials={materials}
              ceilingItems={ceilingItems}
              expenses={expenses}
              team={team}
              labFeatures={labFeatures}
              onToggleLabFeature={toggleLabFeature}
              onSelectProject={setStoredProjectId}
              onUpdateProject={updateProject}
              onNavigate={setActiveTab}
              onProgressChange={(projectId, progress) => updateProject(projectId, { progress })}
              onAddProject={addProject}
              onDeleteProject={deleteProject}
              onAddExpense={addExpense}
              onDeleteExpense={deleteExpense}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onTaskStatusChange={(taskId, status) => updateTask(taskId, { status })}
              onDeleteTask={deleteTask}
              onRestoreTask={restoreTask}
              onAddMaterial={addMaterial}
              onQuantityChange={updateMaterialQuantity}
              onUpdateMaterial={updateMaterial}
              onDeleteMaterial={deleteMaterial}
              onRestoreMaterial={restoreMaterial}
              onAddCeilingItem={addCeilingItem}
              onUpdateCeilingItem={updateCeilingItem}
              onDeleteCeilingItem={deleteCeilingItem}
              onAddMember={addTeamMember}
              onUpdateMember={updateTeamMember}
              onDeleteMember={deleteTeamMember}
              onExportReport={exportReport}
            />
          </WorkspaceErrorBoundary>
          <footer className="dashboard-footer"><span>{activeProject?.name.toUpperCase() ?? "NO PROJECT"} <i /> LOCAL WORKSPACE DATA</span><span>BuildCraft Tracker <b>·</b> Project workspace</span></footer>
        </div>
      </main>
      <ProfileAvatarPicker
        isOpen={avatarPickerOpen}
        avatarId={profileAvatar}
        customImage={profileCustomImage}
        profileName={displayName}
        profileRole={displayRole}
        onSelectAvatar={(id) => setProfileAvatar(id)}
        onSaveProfile={({ name, role }) => {
          setProfileName(name);
          setProfileRole(role);
        }}
        onUploadCustom={(dataUrl) => {
          setProfileCustomImage(dataUrl);
          setProfileAvatar("custom");
        }}
        onClearCustom={() => {
          setProfileCustomImage("");
          if (profileAvatar === "custom") setProfileAvatar("emerald-lime");
        }}
        onExportBackup={exportBackup}
        onImportBackup={importBackup}
        onResetDemo={resetDemoData}
        onLogout={() => setIsAuthenticated(false)}
        onClose={() => setAvatarPickerOpen(false)}
      />
    </div>
  );
}

function formatDate(dateString) {
  if (!dateString) return "No date";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${dateString}T12:00:00`));
}

export default App;
