export type TournamentRole = "Tanque" | "DPS" | "Support" | "Todos los Roles";

export type CompetitiveRank =
  | "Bronce"
  | "Plata"
  | "Oro"
  | "Platino"
  | "Esmeralda"
  | "Diamante"
  | "Master"
  | "GrandMaster"
  | "Champeon"
  | "Sin Rango";

export interface RankOption {
  id: CompetitiveRank;
  name: string;
  image: string;
}

const R2_RANKS_CDN = "https://pub-def6d9ceb4ef4e8f84ee8a391d2b0b27.r2.dev/rangos";

export const OVERWATCH_RANKS: RankOption[] = [
  { id: "Bronce", name: "Bronce", image: `${R2_RANKS_CDN}/Bronce.png` },
  { id: "Plata", name: "Plata", image: `${R2_RANKS_CDN}/Plata.png` },
  { id: "Oro", name: "Oro", image: `${R2_RANKS_CDN}/Oro.png` },
  { id: "Platino", name: "Platino", image: `${R2_RANKS_CDN}/Platino.png` },
  { id: "Esmeralda", name: "Esmeralda", image: `${R2_RANKS_CDN}/Esmeralda.png` },
  { id: "Diamante", name: "Diamante", image: `${R2_RANKS_CDN}/Diamante.png` },
  { id: "Master", name: "Master", image: `${R2_RANKS_CDN}/Master.png` },
  { id: "GrandMaster", name: "GrandMaster", image: `${R2_RANKS_CDN}/GrandMaster.png` },
  { id: "Champeon", name: "Campeón", image: `${R2_RANKS_CDN}/Champeon.png` },
  { id: "Sin Rango", name: "Sin Rango / Unranked", image: "" },
];

export type CoreQuestionKey =
  | "isCaptain"
  | "battleNetId"
  | "discordId"
  | "email"
  | "preferredRole"
  | "ranks"
  | "careerFiles"
  | "draftName"
  | "favoriteHero";

export type FormQuestionType =
  | "text"
  | "textarea"
  | "email"
  | "yes_no"
  | "select"
  | "roles"
  | "ranks"
  | "file"
  | "requirement";

export interface TournamentFormQuestion {
  id: string;
  systemKey?: CoreQuestionKey;
  label: string;
  badgeText?: string;
  description?: string;
  placeholder?: string;
  type: FormQuestionType;
  required: boolean;
  enabled: boolean;
  yesLabel?: string;
  noLabel?: string;
  options?: string[];
  includeRoles?: boolean;
  roleOptions?: TournamentRole[];
  allowMultipleRoles?: boolean;
  includeRanks?: boolean;
  rankMode?: "single" | "per_role";
  rankRoles?: ("Tanque" | "DPS" | "Support")[];
  allowedRanks?: CompetitiveRank[];
  includeTextInput?: boolean;
  textInputLabel?: string;
  textInputPlaceholder?: string;
}

export interface TournamentFormConfig {
  badge: string;
  title: string;
  subtitle: string;
  submitButtonText: string;
  questions: TournamentFormQuestion[];
  updatedAt?: string;
}

export interface CustomQuestionAnswer {
  questionId: string;
  label: string;
  value?: string;
  roles?: TournamentRole[];
  rank?: CompetitiveRank;
  ranksByRole?: Partial<Record<"Tanque" | "DPS" | "Support", CompetitiveRank>>;
}

export const ALL_COMPETITIVE_RANKS: CompetitiveRank[] = OVERWATCH_RANKS.map((r) => r.id);

export const DEFAULT_TOURNAMENT_FORM_CONFIG: TournamentFormConfig = {
  badge: "Inscripción Oficial",
  title: "Formulario de Registro al Torneo",
  subtitle:
    "Rellena los siguientes campos con la información de tu cuenta. Te enviaremos un comprobante automático a tu correo electrónico.",
  submitButtonText: "Enviar Inscripción",
  questions: [
    {
      id: "q-captain",
      systemKey: "isCaptain",
      label: "¿Quieres ser Capitán en el Torneo?",
      badgeText: "(Cupos limitados)",
      description:
        "Los capitanes participarán en el draft en vivo para seleccionar a sus compañeros de equipo.",
      type: "yes_no",
      required: true,
      enabled: true,
      yesLabel: "SÍ, QUIERO SER CAPITÁN",
      noLabel: "NO, SOLO JUGADOR",
    },
    {
      id: "q-battlenet",
      systemKey: "battleNetId",
      label: "Déjanos aquí tu ID de Battle.net",
      description:
        "Te llegará una solicitud de parte de Overplay para que aceptes. No te olvides de añadir el #. Nuestro BattleTag oficial es: OVERPLAY#11220",
      placeholder: "Ej: Jugador#12345",
      type: "text",
      required: true,
      enabled: true,
    },
    {
      id: "q-discord",
      systemKey: "discordId",
      label: "Déjanos tu ID de Discord",
      description:
        "Tienes que aceptar la solicitud para que te informemos si fuiste aceptado o no en el torneo además de preguntarte algunas cosas más si es necesario.",
      placeholder: "Ej: mi_usuario o usuario#1234",
      type: "text",
      required: true,
      enabled: true,
    },
    {
      id: "q-email",
      systemKey: "email",
      label: "Correo Electrónico de Contacto",
      description:
        "Te enviaremos automáticamente una copia y comprobante con todos los datos que registres en este formulario.",
      placeholder: "ejemplo@correo.com",
      type: "email",
      required: true,
      enabled: true,
    },
    {
      id: "q-role",
      systemKey: "preferredRole",
      label: "¿Qué rol vas a jugar?",
      description:
        'En caso de que coloques "Todos los Roles", nosotros asignaremos tu rol según las necesidades del bracket.',
      type: "roles",
      required: true,
      enabled: true,
      includeRoles: true,
      roleOptions: ["Tanque", "DPS", "Support", "Todos los Roles"],
      allowMultipleRoles: false,
    },
    {
      id: "q-ranks",
      systemKey: "ranks",
      label: "Rangos Competitivos por Rol",
      description:
        "Marca la medalla del rango actual más alto que posees en cada uno de los 3 roles.",
      type: "ranks",
      required: true,
      enabled: true,
      includeRanks: true,
      rankMode: "per_role",
      rankRoles: ["Tanque", "DPS", "Support"],
      allowedRanks: ALL_COMPETITIVE_RANKS,
    },
    {
      id: "q-career",
      systemKey: "careerFiles",
      label: "Deja aquí tu Perfil de Carrera",
      description:
        "Mostrando tu total de horas y las tres últimas temporadas competitivas (en caso de no tener rango antes tienes que sacar el rango competitivo y mostrarnos igualmente las otras temporadas previas para certificar que no tenías rango). Puedes subir formato PDF o hasta 5 imágenes de capturas.",
      type: "file",
      required: false,
      enabled: true,
    },
    {
      id: "q-draft-name",
      systemKey: "draftName",
      label: "Nombre para el Draft",
      description: "Cómo quieres que se te vea en la transmisión y tablas.",
      placeholder: "Ej: KillerWolf",
      type: "text",
      required: true,
      enabled: true,
    },
    {
      id: "q-favorite-hero",
      systemKey: "favoriteHero",
      label: "Héroe Favorito",
      description: "No es necesario que sea el que más sepas jugar.",
      placeholder: "Ej: Reinhardt, Ana, Tracer...",
      type: "text",
      required: true,
      enabled: true,
    },
  ],
};

export interface TournamentRegistrationData {
  id: string;
  tournamentId: string;
  tournamentName: string;
  email: string;
  isCaptain: boolean;
  battleNetId: string;
  discordId: string;
  preferredRole: TournamentRole;
  rankTank: CompetitiveRank;
  rankDps: CompetitiveRank;
  rankSupport: CompetitiveRank;
  draftName: string;
  favoriteHero: string;
  careerFileUrls: string[];
  customAnswers?: CustomQuestionAnswer[];
  status: "pending" | "approved" | "rejected" | "contacted";
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}
