import { useState, useEffect } from "react";
import {
  ClipboardList,
  Plus,
  Trash2,
  Edit3,
  ChevronUp,
  ChevronDown,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Shield,
  Swords,
  Heart,
  Shuffle,
  Trophy,
  Crown,
  Mail,
  Upload,
  Sparkles,
  RotateCcw,
  X,
  FileText,
  ListChecks,
  Type,
  AlignLeft,
  CheckSquare,
  Sliders,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  TournamentFormConfig,
  TournamentFormQuestion,
  FormQuestionType,
  TournamentRole,
  CompetitiveRank,
  OVERWATCH_RANKS,
  ALL_COMPETITIVE_RANKS,
  DEFAULT_TOURNAMENT_FORM_CONFIG,
} from "../../types/tournament";
import { Button } from "../ui/Button";
import { cn } from "../../utils/cn";

const ALL_ROLES: {
  id: TournamentRole;
  label: string;
  icon: typeof Shield;
  color: string;
  activeBg: string;
}[] = [
  {
    id: "Tanque",
    label: "Tanque",
    icon: Shield,
    color: "text-blue-400",
    activeBg: "border-blue-500 bg-blue-500/15 text-blue-200",
  },
  {
    id: "DPS",
    label: "DPS",
    icon: Swords,
    color: "text-red-400",
    activeBg: "border-red-500 bg-red-500/15 text-red-200",
  },
  {
    id: "Support",
    label: "Support",
    icon: Heart,
    color: "text-emerald-400",
    activeBg: "border-emerald-500 bg-emerald-500/15 text-emerald-200",
  },
  {
    id: "Todos los Roles",
    label: "Todos los Roles",
    icon: Shuffle,
    color: "text-amber-400",
    activeBg: "border-amber-500 bg-amber-500/15 text-amber-200",
  },
];

const CORE_RANK_ROLES: ("Tanque" | "DPS" | "Support")[] = ["Tanque", "DPS", "Support"];

const QUESTION_TYPE_OPTIONS: {
  value: FormQuestionType;
  label: string;
  desc: string;
  icon: typeof Type;
}[] = [
  {
    value: "requirement",
    label: "Requisito (Roles / Rangos)",
    desc: "Ideal para requisitos de rol (Tanque/DPS/Support) y/o rangos.",
    icon: Sliders,
  },
  {
    value: "text",
    label: "Texto Corto",
    desc: "Una línea de texto (ej: Nick, enlace, horario).",
    icon: Type,
  },
  {
    value: "textarea",
    label: "Texto Largo",
    desc: "Párrafo extenso para explicaciones o detalles.",
    icon: AlignLeft,
  },
  {
    value: "yes_no",
    label: "Sí / No",
    desc: "Dos botones grandes de confirmación.",
    icon: CheckSquare,
  },
  {
    value: "select",
    label: "Lista de Opciones",
    desc: "El jugador elige una opción de tu lista personalizada.",
    icon: ListChecks,
  },
  {
    value: "roles",
    label: "Selector de Roles",
    desc: "Tarjetas visuales de Tanque, DPS, Support.",
    icon: Shield,
  },
  {
    value: "ranks",
    label: "Selector de Rangos",
    desc: "Medallas oficiales de Overwatch por rol o general.",
    icon: Trophy,
  },
];

function getTypeLabel(type: FormQuestionType): string {
  switch (type) {
    case "requirement":
      return "Requisito";
    case "text":
      return "Texto Corto";
    case "textarea":
      return "Texto Largo";
    case "email":
      return "Correo";
    case "yes_no":
      return "Sí / No";
    case "select":
      return "Opciones";
    case "roles":
      return "Roles";
    case "ranks":
      return "Rangos";
    case "file":
      return "Archivos";
    default:
      return type;
  }
}

export function TournamentFormEditor() {
  const [config, setConfig] = useState<TournamentFormConfig>(DEFAULT_TOURNAMENT_FORM_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Modal state for creating / editing a question
  const [editingQuestion, setEditingQuestion] = useState<TournamentFormQuestion | null>(null);
  const [isNewQuestion, setIsNewQuestion] = useState(false);
  const [newOptionText, setNewOptionText] = useState("");

  // Load config from Supabase (team_groups id = config_tournament_form)
  useEffect(() => {
    let alive = true;
    const loadConfig = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("team_groups")
          .select("description")
          .eq("id", "config_tournament_form")
          .single();

        if (!alive) return;
        if (!error && data?.description) {
          const parsed = JSON.parse(data.description);
          if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
            setConfig({
              badge: parsed.badge || DEFAULT_TOURNAMENT_FORM_CONFIG.badge,
              title: parsed.title || DEFAULT_TOURNAMENT_FORM_CONFIG.title,
              subtitle: parsed.subtitle || DEFAULT_TOURNAMENT_FORM_CONFIG.subtitle,
              submitButtonText:
                parsed.submitButtonText || DEFAULT_TOURNAMENT_FORM_CONFIG.submitButtonText,
              questions: parsed.questions,
              updatedAt: parsed.updatedAt,
            });
          }
        }
      } catch (err) {
        console.warn("[TournamentFormEditor] Usando configuración base:", err);
      } finally {
        if (alive) setIsLoading(false);
      }
    };
    loadConfig();
    return () => {
      alive = false;
    };
  }, []);

  // Save config to Supabase
  const handleSaveToSupabase = async () => {
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const payloadToSave: TournamentFormConfig = {
        ...config,
        updatedAt: new Date().toISOString(),
      };

      const { error } = await supabase.from("team_groups").upsert(
        {
          id: "config_tournament_form",
          title: "Formulario de Inscripción al Torneo",
          description: JSON.stringify(payloadToSave),
          accent: "ember",
          order_index: 995,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (error) {
        throw new Error(error.message || "Error al guardar en Supabase");
      }

      setConfig(payloadToSave);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err: any) {
      console.error("Error guardando formulario en Supabase:", err);
      setSaveError(err.message || "Error al sincronizar con Supabase.");
    } finally {
      setIsSaving(false);
    }
  };

  // Reorder questions
  const moveQuestion = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= config.questions.length) return;
    const updated = [...config.questions];
    const [item] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, item);
    setConfig((prev) => ({ ...prev, questions: updated }));
  };

  const toggleQuestionEnabled = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === id ? { ...q, enabled: !q.enabled } : q
      ),
    }));
  };

  const deleteQuestion = (q: TournamentFormQuestion) => {
    if (q.systemKey) {
      alert(
        "Esta es una pregunta base del sistema. Puedes editar su texto o desactivarla con el botón del ojo para ocultarla del formulario."
      );
      return;
    }
    if (!window.confirm(`¿Eliminar el requisito "${q.label}"?`)) return;
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.filter((item) => item.id !== q.id),
    }));
  };

  const handleResetDefaults = () => {
    if (
      !window.confirm(
        "¿Restaurar las 9 preguntas originales del formulario? Se perderán los requisitos personalizados que no estén guardados."
      )
    ) {
      return;
    }
    setConfig(DEFAULT_TOURNAMENT_FORM_CONFIG);
  };

  const openNewRequirementModal = () => {
    setIsNewQuestion(true);
    setNewOptionText("");
    setEditingQuestion({
      id: `req-${Date.now()}`,
      label: "",
      badgeText: "",
      description: "",
      placeholder: "",
      type: "requirement",
      required: true,
      enabled: true,
      yesLabel: "Sí, cumplo el requisito",
      noLabel: "No",
      options: ["Opción 1", "Opción 2"],
      includeRoles: true,
      roleOptions: ["Tanque", "DPS", "Support"],
      allowMultipleRoles: false,
      includeRanks: true,
      rankMode: "per_role",
      rankRoles: ["Tanque", "DPS", "Support"],
      allowedRanks: [...ALL_COMPETITIVE_RANKS],
      includeTextInput: false,
      textInputLabel: "Detalles o comentario adicional",
      textInputPlaceholder: "Escribe aquí...",
    });
  };

  const openEditQuestionModal = (q: TournamentFormQuestion) => {
    setIsNewQuestion(false);
    setNewOptionText("");
    setEditingQuestion({
      ...q,
      roleOptions: q.roleOptions ? [...q.roleOptions] : ["Tanque", "DPS", "Support"],
      rankRoles: q.rankRoles ? [...q.rankRoles] : ["Tanque", "DPS", "Support"],
      allowedRanks: q.allowedRanks ? [...q.allowedRanks] : [...ALL_COMPETITIVE_RANKS],
      options: q.options ? [...q.options] : [],
    });
  };

  const handleSaveQuestionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.label.trim()) return;

    const cleaned: TournamentFormQuestion = {
      ...editingQuestion,
      label: editingQuestion.label.trim(),
      badgeText: editingQuestion.badgeText?.trim() || "",
      description: editingQuestion.description?.trim() || "",
      placeholder: editingQuestion.placeholder?.trim() || "",
    };

    if (isNewQuestion) {
      setConfig((prev) => ({
        ...prev,
        questions: [...prev.questions, cleaned],
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        questions: prev.questions.map((q) => (q.id === cleaned.id ? cleaned : q)),
      }));
    }

    setEditingQuestion(null);
  };

  // Helpers inside modal
  const toggleModalRoleOption = (role: TournamentRole) => {
    if (!editingQuestion) return;
    const current = editingQuestion.roleOptions || [];
    const exists = current.includes(role);
    const updated = exists
      ? current.filter((r) => r !== role)
      : [...current, role];
    // Keep rankRoles aligned if per_role
    const updatedRankRoles = updated.filter(
      (r): r is "Tanque" | "DPS" | "Support" =>
        r === "Tanque" || r === "DPS" || r === "Support"
    );
    setEditingQuestion({
      ...editingQuestion,
      roleOptions: updated,
      rankRoles:
        updatedRankRoles.length > 0
          ? updatedRankRoles
          : editingQuestion.rankRoles || ["Tanque", "DPS", "Support"],
    });
  };

  const toggleModalRankRole = (role: "Tanque" | "DPS" | "Support") => {
    if (!editingQuestion) return;
    const current = editingQuestion.rankRoles || [];
    const exists = current.includes(role);
    const updated = exists ? current.filter((r) => r !== role) : [...current, role];
    if (updated.length === 0) return;
    setEditingQuestion({ ...editingQuestion, rankRoles: updated });
  };

  const toggleModalAllowedRank = (rank: CompetitiveRank) => {
    if (!editingQuestion) return;
    const current = editingQuestion.allowedRanks || [];
    const exists = current.includes(rank);
    const updated = exists ? current.filter((r) => r !== rank) : [...current, rank];
    if (updated.length === 0) return;
    setEditingQuestion({ ...editingQuestion, allowedRanks: updated });
  };

  const applyRankPreset = (preset: "all" | "metal" | "mid" | "high") => {
    if (!editingQuestion) return;
    const map: Record<typeof preset, CompetitiveRank[]> = {
      all: [...ALL_COMPETITIVE_RANKS],
      metal: ["Bronce", "Plata", "Oro", "Platino"],
      mid: ["Oro", "Platino", "Esmeralda", "Diamante"],
      high: ["Diamante", "Master", "GrandMaster", "Champeon"],
    };
    setEditingQuestion({ ...editingQuestion, allowedRanks: map[preset] });
  };

  const activeCount = config.questions.filter((q) => q.enabled).length;
  const customCount = config.questions.filter((q) => !q.systemKey).length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-orange-300">
            <ClipboardList className="h-3.5 w-3.5" />
            <span>CMS Formulario de Torneo · Supabase</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold uppercase italic text-white">
            Editor del <span className="text-brand-gradient">Formulario de Inscripción</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-white/60">
            Edita las preguntas actuales del torneo o crea nuevos requisitos contundentes con opciones de{" "}
            <span className="text-blue-300 font-semibold">Tanque</span>,{" "}
            <span className="text-red-300 font-semibold">DPS</span>,{" "}
            <span className="text-emerald-300 font-semibold">Support</span> y{" "}
            <span className="text-amber-300 font-semibold">Rangos Competitivos</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowPreview((p) => !p)}
            className="text-xs border border-white/10"
          >
            {showPreview ? (
              <>
                <Sliders className="h-3.5 w-3.5 text-orange-400" />
                <span>Volver al Editor</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-amber-400" />
                <span>Vista Previa</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={openNewRequirementModal}
            className="text-xs border border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            <span>Agregar Requisito</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleSaveToSupabase}
            disabled={isSaving}
            className="text-xs"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>Guardar en Supabase</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Feedback banners */}
      {saveSuccess && (
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            ¡Formulario guardado en Supabase! La web ya muestra las preguntas y requisitos actualizados.
          </span>
        </div>
      )}

      {saveError && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{saveError}</span>
          </div>
          <button onClick={() => setSaveError(null)} className="text-white/50 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-12 flex flex-col items-center justify-center py-20 text-white/50">
          <Loader2 className="h-8 w-8 animate-spin text-orange-400" />
          <p className="mt-3 text-sm">Cargando configuración del formulario desde Supabase...</p>
        </div>
      ) : showPreview ? (
        /* LIVE PREVIEW MODE */
        <div className="mt-8 mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0a0a0f] overflow-hidden shadow-2xl">
          <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-400 to-violet-500" />
          <div className="p-6 sm:p-8">
            <div className="border-b border-white/10 pb-5">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-orange-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
                  {config.badge}
                </span>
              </div>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-white">
                {config.title}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-white/60">{config.subtitle}</p>
            </div>

            <div className="mt-6 space-y-5">
              {config.questions
                .filter((q) => q.enabled)
                .map((q) => {
                  const visibleRanks = OVERWATCH_RANKS.filter(
                    (r) => !q.allowedRanks || q.allowedRanks.length === 0 || q.allowedRanks.includes(r.id)
                  );
                  const showRoles = q.type === "roles" || q.includeRoles;
                  const showRanks = q.type === "ranks" || q.includeRanks;
                  const rolesToRender = ALL_ROLES.filter((r) =>
                    (q.roleOptions && q.roleOptions.length > 0
                      ? q.roleOptions
                      : (["Tanque", "DPS", "Support"] as TournamentRole[])
                    ).includes(r.id)
                  );
                  const rankRolesToRender =
                    q.rankRoles && q.rankRoles.length > 0 ? q.rankRoles : CORE_RANK_ROLES;

                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white/90">
                          {q.label}{" "}
                          {q.badgeText && (
                            <span className="text-amber-400/90 font-normal normal-case">
                              {q.badgeText}
                            </span>
                          )}{" "}
                          {q.required && <span className="text-orange-400">*</span>}
                        </label>
                      </div>
                      {q.description && (
                        <p className="mt-1 text-xs text-white/60 leading-relaxed">
                          {q.description}
                        </p>
                      )}

                      {/* Type inputs */}
                      {(q.type === "text" || q.type === "email") && (
                        <input
                          type="text"
                          disabled
                          placeholder={q.placeholder || "Respuesta..."}
                          className="mt-3 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white/70 placeholder-white/30"
                        />
                      )}

                      {q.type === "textarea" && (
                        <textarea
                          rows={2}
                          disabled
                          placeholder={q.placeholder || "Escribe tu respuesta..."}
                          className="mt-3 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white/70 placeholder-white/30"
                        />
                      )}

                      {q.type === "yes_no" && (
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-center text-xs font-bold text-amber-200">
                            {q.yesLabel || "SÍ"}
                          </div>
                          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center text-xs font-bold text-white/70">
                            {q.noLabel || "NO"}
                          </div>
                        </div>
                      )}

                      {q.type === "select" && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {(q.options || []).map((opt, idx) => (
                            <span
                              key={idx}
                              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80"
                            >
                              {opt}
                            </span>
                          ))}
                        </div>
                      )}

                      {q.type === "file" && (
                        <div className="mt-3 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-black/30 p-4 text-center">
                          <Upload className="h-5 w-5 text-orange-400/80 mb-1" />
                          <span className="text-xs text-white/70">
                            Zona de subida de imágenes o PDF (hasta 5 archivos)
                          </span>
                        </div>
                      )}

                      {showRoles && rolesToRender.length > 0 && (
                        <div className="mt-3.5">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50 mb-2">
                            {q.allowMultipleRoles
                              ? "Roles disponibles (selección múltiple):"
                              : "Selecciona tu rol:"}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {rolesToRender.map((r) => {
                              const Icon = r.icon;
                              return (
                                <div
                                  key={r.id}
                                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                                >
                                  <Icon className={cn("h-5 w-5", r.color)} />
                                  <span className="text-xs font-bold text-white/80">{r.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {showRanks && (
                        <div className="mt-3.5 space-y-2.5">
                          {q.rankMode === "single" ? (
                            <div className="rounded-lg border border-white/5 bg-black/30 p-3">
                              <span className="text-xs font-bold text-amber-300 block mb-2">
                                Rango Competitivo requerido:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {visibleRanks.map((rank) => (
                                  <span
                                    key={rank.id}
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/75"
                                  >
                                    {rank.image && (
                                      <img
                                        src={rank.image}
                                        alt={rank.name}
                                        className="h-3.5 w-3.5 object-contain"
                                      />
                                    )}
                                    <span>{rank.name}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            rankRolesToRender.map((roleName) => (
                              <div
                                key={roleName}
                                className="rounded-lg border border-white/5 bg-black/30 p-3"
                              >
                                <span
                                  className={cn(
                                    "text-xs font-bold block mb-2",
                                    roleName === "Tanque"
                                      ? "text-blue-400"
                                      : roleName === "DPS"
                                      ? "text-red-400"
                                      : "text-emerald-400"
                                  )}
                                >
                                  Rango en {roleName.toUpperCase()}:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {visibleRanks.map((rank) => (
                                    <span
                                      key={`${roleName}-${rank.id}`}
                                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/75"
                                    >
                                      {rank.image && (
                                        <img
                                          src={rank.image}
                                          alt={rank.name}
                                          className="h-3.5 w-3.5 object-contain"
                                        />
                                      )}
                                      <span>{rank.name}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {q.includeTextInput && (
                        <div className="mt-3">
                          {q.textInputLabel && (
                            <span className="text-[11px] font-semibold text-white/60 block mb-1">
                              {q.textInputLabel}
                            </span>
                          )}
                          <input
                            type="text"
                            disabled
                            placeholder={q.textInputPlaceholder || "Detalle adicional..."}
                            className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white/70 placeholder-white/30"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="mt-6 flex justify-end border-t border-white/10 pt-4">
              <div className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-2.5 text-xs font-black uppercase text-white">
                <Sparkles className="h-4 w-4" />
                <span>{config.submitButtonText}</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* EDITOR MODE */
        <div className="mt-8 space-y-8">
          {/* 1. Configuración General de Cabecera */}
          <div className="card-surface rounded-2xl border border-white/10 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold uppercase italic text-white">
                  Cabecera del Formulario
                </h2>
                <p className="text-xs text-white/50">
                  Textos principales que aparecen al abrir el modal de inscripción en la web.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-300">
                  {activeCount} Activas
                </span>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-semibold text-amber-300">
                  {customCount} Requisitos Extra
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Etiqueta Superior (Badge)
                </label>
                <input
                  type="text"
                  value={config.badge}
                  onChange={(e) => setConfig({ ...config, badge: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Texto del Botón Enviar
                </label>
                <input
                  type="text"
                  value={config.submitButtonText}
                  onChange={(e) =>
                    setConfig({ ...config, submitButtonText: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Título del Formulario
                </label>
                <input
                  type="text"
                  value={config.title}
                  onChange={(e) => setConfig({ ...config, title: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white font-semibold focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Subtítulo / Instrucciones Iniciales
                </label>
                <input
                  type="text"
                  value={config.subtitle}
                  onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Listado de Preguntas y Requisitos */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold uppercase italic text-white">
                  Preguntas & Requisitos ({config.questions.length})
                </h2>
                <p className="text-xs text-white/50">
                  Ordena, edita, oculta o agrega nuevos requisitos con opciones de Tanque, DPS, Support y Rangos.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetDefaults}
                  className="text-xs text-white/60 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restaurar Base</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={openNewRequirementModal}
                  className="text-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nuevo Requisito</span>
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              {config.questions.map((q, index) => {
                const hasRoles = q.type === "roles" || q.includeRoles;
                const hasRanks = q.type === "ranks" || q.includeRanks;

                return (
                  <div
                    key={q.id}
                    className={cn(
                      "card-surface group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition-all",
                      q.enabled
                        ? "border-white/10 hover:border-orange-500/40"
                        : "border-white/5 bg-white/[0.01] opacity-55"
                    )}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {/* Order number & arrows */}
                      <div className="flex flex-col items-center gap-0.5 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => moveQuestion(index, "up")}
                          disabled={index === 0}
                          className="rounded p-0.5 text-white/40 hover:bg-white/10 hover:text-white disabled:opacity-20 cursor-pointer"
                          title="Subir"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <span className="font-mono text-[11px] font-bold text-orange-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <button
                          type="button"
                          onClick={() => moveQuestion(index, "down")}
                          disabled={index === config.questions.length - 1}
                          className="rounded p-0.5 text-white/40 hover:bg-white/10 hover:text-white disabled:opacity-20 cursor-pointer"
                          title="Bajar"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                              q.systemKey
                                ? "border-white/15 bg-white/5 text-white/70"
                                : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            )}
                          >
                            {q.systemKey ? "Base" : "Requisito Extra"}
                          </span>
                          <span className="rounded-full border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-200">
                            {getTypeLabel(q.type)}
                          </span>
                          {q.required ? (
                            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                              Obligatorio
                            </span>
                          ) : (
                            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/45">
                              Opcional
                            </span>
                          )}
                          {!q.enabled && (
                            <span className="rounded-full border border-white/15 bg-black/50 px-2 py-0.5 text-[10px] font-semibold text-white/50">
                              Oculto en la web
                            </span>
                          )}
                        </div>

                        <h3 className="mt-1.5 font-display text-base font-bold text-white">
                          {q.label}{" "}
                          {q.badgeText && (
                            <span className="text-xs font-normal text-amber-400">
                              {q.badgeText}
                            </span>
                          )}
                        </h3>

                        {q.description && (
                          <p className="mt-0.5 text-xs text-white/55 line-clamp-2">
                            {q.description}
                          </p>
                        )}

                        {/* Active Roles & Ranks summary pills */}
                        {(hasRoles || hasRanks) && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            {hasRoles && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-200">
                                <Shield className="h-3 w-3 text-blue-400" />
                                Roles:{" "}
                                {(q.roleOptions && q.roleOptions.length > 0
                                  ? q.roleOptions
                                  : ["Tanque", "DPS", "Support"]
                                ).join(", ")}
                              </span>
                            )}
                            {hasRanks && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                                <Trophy className="h-3 w-3 text-amber-400" />
                                Rangos ({q.rankMode === "single" ? "General" : "Por Rol"}):{" "}
                                {q.allowedRanks && q.allowedRanks.length < OVERWATCH_RANKS.length
                                  ? `${q.allowedRanks.length} seleccionados`
                                  : "Todos"}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => toggleQuestionEnabled(q.id)}
                        title={q.enabled ? "Ocultar en la web" : "Mostrar en la web"}
                        className={cn(
                          "flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                          q.enabled
                            ? "border-white/10 bg-white/5 text-white/70 hover:text-white"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        )}
                      >
                        {q.enabled ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden md:inline">
                          {q.enabled ? "Visible" : "Oculta"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditQuestionModal(q)}
                        className="flex items-center gap-1.5 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500/20 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Editar</span>
                      </button>

                      {!q.systemKey && (
                        <button
                          type="button"
                          onClick={() => deleteQuestion(q)}
                          title="Eliminar requisito"
                          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA CREAR / EDITAR PREGUNTA O REQUISITO */}
      {editingQuestion && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-black/85 backdrop-blur-md">
          <form
            onSubmit={handleSaveQuestionModal}
            className="card-surface relative my-auto flex max-h-[calc(100vh-5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-orange-500/30 bg-[#0a0a0e] p-4 sm:p-6 md:p-7 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold uppercase italic text-white">
                    {isNewQuestion ? "Agregar Nuevo Requisito" : "Editar Pregunta / Requisito"}
                  </h3>
                  <p className="text-xs text-white/50">
                    Configura el texto, tipo de entrada y activa Roles (Tanque/DPS/Support) o Rangos si lo necesitas.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="rounded-full p-2 text-white/40 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="mt-5 flex-1 overflow-y-auto space-y-5 pr-1">
              {/* Título & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                    Pregunta o Título del Requisito <span className="text-orange-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingQuestion.label}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, label: e.target.value })
                    }
                    placeholder="Ej: Rango mínimo para jugar Soporte / Disponibilidad de horario..."
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                    Etiqueta Corta (Opcional)
                  </label>
                  <input
                    type="text"
                    value={editingQuestion.badgeText || ""}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, badgeText: e.target.value })
                    }
                    placeholder="Ej: (Obligatorio)"
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-amber-300 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Descripción / Regla Explicativa
                </label>
                <textarea
                  rows={2}
                  value={editingQuestion.description || ""}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, description: e.target.value })
                  }
                  placeholder="Explica claramente el requisito para que el jugador sepa qué responder o cumplir."
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* Tipo de respuesta (para requisitos nuevos o no-sistema) */}
              {!editingQuestion.systemKey && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-2">
                    Tipo de Respuesta Base
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {QUESTION_TYPE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = editingQuestion.type === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setEditingQuestion({
                              ...editingQuestion,
                              type: opt.value,
                              includeRoles:
                                opt.value === "roles"
                                  ? true
                                  : editingQuestion.includeRoles,
                              includeRanks:
                                opt.value === "ranks"
                                  ? true
                                  : editingQuestion.includeRanks,
                            })
                          }
                          className={cn(
                            "flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                            active
                              ? "border-orange-500 bg-orange-500/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/25 hover:text-white"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0 mt-0.5",
                              active ? "text-orange-400" : "text-white/40"
                            )}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold leading-tight">{opt.label}</div>
                            <div className="text-[10px] text-white/45 leading-snug mt-0.5">
                              {opt.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Placeholder para texto/email/textarea */}
              {(editingQuestion.type === "text" ||
                editingQuestion.type === "email" ||
                editingQuestion.type === "textarea") && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-white/70 mb-1.5">
                    Texto de Ejemplo (Placeholder)
                  </label>
                  <input
                    type="text"
                    value={editingQuestion.placeholder || ""}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, placeholder: e.target.value })
                    }
                    placeholder="Ej: Escribe tu respuesta aquí..."
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Etiquetas Sí / No */}
              {editingQuestion.type === "yes_no" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                      Texto Botón SÍ
                    </label>
                    <input
                      type="text"
                      value={editingQuestion.yesLabel || ""}
                      onChange={(e) =>
                        setEditingQuestion({ ...editingQuestion, yesLabel: e.target.value })
                      }
                      placeholder="Ej: SÍ, CUMPLO EL REQUISITO"
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1">
                      Texto Botón NO
                    </label>
                    <input
                      type="text"
                      value={editingQuestion.noLabel || ""}
                      onChange={(e) =>
                        setEditingQuestion({ ...editingQuestion, noLabel: e.target.value })
                      }
                      placeholder="Ej: NO"
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Opciones personalizadas para select */}
              {editingQuestion.type === "select" && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-white/70">
                    Opciones de la Lista
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newOptionText}
                      onChange={(e) => setNewOptionText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (!newOptionText.trim()) return;
                          setEditingQuestion({
                            ...editingQuestion,
                            options: [...(editingQuestion.options || []), newOptionText.trim()],
                          });
                          setNewOptionText("");
                        }
                      }}
                      placeholder="Escribe una opción y presiona Agregar..."
                      className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (!newOptionText.trim()) return;
                        setEditingQuestion({
                          ...editingQuestion,
                          options: [...(editingQuestion.options || []), newOptionText.trim()],
                        });
                        setNewOptionText("");
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(editingQuestion.options || []).map((opt, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-white"
                      >
                        {opt}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingQuestion({
                              ...editingQuestion,
                              options: (editingQuestion.options || []).filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-white/40 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* MÓDULO DE ROLES: TANQUE, DPS, SUPPORT */}
              <div className="rounded-2xl border border-blue-500/25 bg-blue-500/[0.04] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Shield className="h-4 w-4 text-blue-400" />
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-white block">
                        Opciones de Roles (Tanque · DPS · Support)
                      </span>
                      <span className="text-[11px] text-white/55">
                        Actívalo para que este requisito incluya selección de roles de Overwatch.
                      </span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(
                        editingQuestion.includeRoles || editingQuestion.type === "roles"
                      )}
                      disabled={editingQuestion.systemKey === "preferredRole"}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          includeRoles: e.target.checked,
                          roleOptions:
                            editingQuestion.roleOptions && editingQuestion.roleOptions.length > 0
                              ? editingQuestion.roleOptions
                              : ["Tanque", "DPS", "Support"],
                        })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/15 rounded-full peer peer-checked:bg-blue-500 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
                  </label>
                </div>

                {(editingQuestion.includeRoles || editingQuestion.type === "roles") && (
                  <div className="pt-2 border-t border-white/10 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ALL_ROLES.map((r) => {
                        const Icon = r.icon;
                        const selected = (editingQuestion.roleOptions || []).includes(r.id);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => toggleModalRoleOption(r.id)}
                            className={cn(
                              "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all cursor-pointer",
                              selected
                                ? r.activeBg
                                : "border-white/10 bg-black/30 text-white/45 hover:text-white"
                            )}
                          >
                            <Icon className={cn("h-4 w-4", selected ? r.color : "text-white/30")} />
                            <span>{r.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {editingQuestion.systemKey !== "preferredRole" && (
                      <label className="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingQuestion.allowMultipleRoles)}
                          onChange={(e) =>
                            setEditingQuestion({
                              ...editingQuestion,
                              allowMultipleRoles: e.target.checked,
                            })
                          }
                          className="rounded border-white/20 bg-black/50 accent-blue-500"
                        />
                        <span>Permitir marcar varios roles a la vez</span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* MÓDULO DE RANGOS COMPETITIVOS */}
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-white block">
                        ¿Requiere Rangos Competitivos?
                      </span>
                      <span className="text-[11px] text-white/55">
                        Activa las medallas de rango de Overwatch y elige cuáles rangos están permitidos.
                      </span>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(
                        editingQuestion.includeRanks || editingQuestion.type === "ranks"
                      )}
                      disabled={editingQuestion.systemKey === "ranks"}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          includeRanks: e.target.checked,
                          rankMode: editingQuestion.rankMode || "per_role",
                          rankRoles:
                            editingQuestion.rankRoles && editingQuestion.rankRoles.length > 0
                              ? editingQuestion.rankRoles
                              : ["Tanque", "DPS", "Support"],
                          allowedRanks:
                            editingQuestion.allowedRanks &&
                            editingQuestion.allowedRanks.length > 0
                              ? editingQuestion.allowedRanks
                              : [...ALL_COMPETITIVE_RANKS],
                        })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-white/15 rounded-full peer peer-checked:bg-amber-500 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
                  </label>
                </div>

                {(editingQuestion.includeRanks || editingQuestion.type === "ranks") && (
                  <div className="pt-2 border-t border-white/10 space-y-3.5">
                    {/* Modo de rango: Por Rol vs General */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingQuestion({ ...editingQuestion, rankMode: "per_role" })
                        }
                        className={cn(
                          "rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer",
                          (editingQuestion.rankMode || "per_role") === "per_role"
                            ? "border-amber-500 bg-amber-500/15 text-white"
                            : "border-white/10 bg-black/30 text-white/55 hover:text-white"
                        )}
                      >
                        <div className="font-bold">Rango por Rol (Tanque / DPS / Support)</div>
                        <div className="text-[10px] text-white/50 mt-0.5">
                          El jugador marca su rango separado para cada rol activado.
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={editingQuestion.systemKey === "ranks"}
                        onClick={() =>
                          setEditingQuestion({ ...editingQuestion, rankMode: "single" })
                        }
                        className={cn(
                          "rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer disabled:opacity-40",
                          editingQuestion.rankMode === "single"
                            ? "border-amber-500 bg-amber-500/15 text-white"
                            : "border-white/10 bg-black/30 text-white/55 hover:text-white"
                        )}
                      >
                        <div className="font-bold">Un Rango General</div>
                        <div className="text-[10px] text-white/50 mt-0.5">
                          Un único selector de rango para este requisito específico.
                        </div>
                      </button>
                    </div>

                    {/* Roles a pedir rango si es per_role */}
                    {(editingQuestion.rankMode || "per_role") === "per_role" && (
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-white/60 block mb-1.5">
                          ¿Para qué roles se pide rango?
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {CORE_RANK_ROLES.map((r) => {
                            const selected = (
                              editingQuestion.rankRoles || CORE_RANK_ROLES
                            ).includes(r);
                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() => toggleModalRankRole(r)}
                                className={cn(
                                  "rounded-lg border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                                  selected
                                    ? r === "Tanque"
                                      ? "border-blue-500 bg-blue-500/20 text-blue-200"
                                      : r === "DPS"
                                      ? "border-red-500 bg-red-500/20 text-red-200"
                                      : "border-emerald-500 bg-emerald-500/20 text-emerald-200"
                                    : "border-white/10 bg-black/30 text-white/40"
                                )}
                              >
                                {r}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Selección de rangos permitidos */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                          Rangos Permitidos / Disponibles:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => applyRankPreset("all")}
                            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/70 hover:text-white cursor-pointer"
                          >
                            Todos
                          </button>
                          <button
                            type="button"
                            onClick={() => applyRankPreset("metal")}
                            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/70 hover:text-white cursor-pointer"
                          >
                            Bronce–Platino
                          </button>
                          <button
                            type="button"
                            onClick={() => applyRankPreset("mid")}
                            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/70 hover:text-white cursor-pointer"
                          >
                            Oro–Diamante
                          </button>
                          <button
                            type="button"
                            onClick={() => applyRankPreset("high")}
                            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/70 hover:text-white cursor-pointer"
                          >
                            Diamante–Campeón
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {OVERWATCH_RANKS.map((rank) => {
                          const selected = (
                            editingQuestion.allowedRanks || ALL_COMPETITIVE_RANKS
                          ).includes(rank.id);
                          return (
                            <button
                              key={rank.id}
                              type="button"
                              onClick={() => toggleModalAllowedRank(rank.id)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
                                selected
                                  ? "border-amber-500 bg-amber-500/20 text-white"
                                  : "border-white/10 bg-black/40 text-white/35 hover:text-white/70"
                              )}
                            >
                              {rank.image && (
                                <img
                                  src={rank.image}
                                  alt={rank.name}
                                  className="h-4 w-4 object-contain"
                                />
                              )}
                              <span>{rank.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Campo de texto extra opcional para requisitos compuestos */}
              {editingQuestion.type === "requirement" && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-white/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingQuestion.includeTextInput)}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          includeTextInput: e.target.checked,
                        })
                      }
                      className="rounded border-white/20 bg-black/50 accent-orange-500"
                    />
                    <span>Agregar también un campo de texto libre dentro de este requisito</span>
                  </label>
                  {editingQuestion.includeTextInput && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <input
                        type="text"
                        value={editingQuestion.textInputLabel || ""}
                        onChange={(e) =>
                          setEditingQuestion({
                            ...editingQuestion,
                            textInputLabel: e.target.value,
                          })
                        }
                        placeholder="Etiqueta del campo (ej: Link o comentario)"
                        className="rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editingQuestion.textInputPlaceholder || ""}
                        onChange={(e) =>
                          setEditingQuestion({
                            ...editingQuestion,
                            textInputPlaceholder: e.target.value,
                          })
                        }
                        placeholder="Placeholder (ej: Escribe aquí...)"
                        className="rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Obligatorio & Visible */}
              <div className="flex flex-wrap items-center gap-6 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-white/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingQuestion.required}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, required: e.target.checked })
                    }
                    className="rounded border-white/20 bg-black/50 accent-orange-500"
                  />
                  <span>Requisito Obligatorio (*)</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-white/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingQuestion.enabled}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, enabled: e.target.checked })
                    }
                    className="rounded border-white/20 bg-black/50 accent-emerald-500"
                  />
                  <span>Visible en el formulario web</span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="mt-5 flex shrink-0 items-center justify-end gap-3 border-t border-white/10 pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingQuestion(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={!editingQuestion.label.trim()}>
                <CheckCircle2 className="h-4 w-4" />
                <span>{isNewQuestion ? "Agregar al Formulario" : "Guardar Cambios"}</span>
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
