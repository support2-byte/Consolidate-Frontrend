export function buildRoleMap(rolePermissions) {
  const map = {};
  for (const row of rolePermissions) {
    if (!map[row.module_code]) map[row.module_code] = [];
    map[row.module_code].push(row.action_code);
  }
  return map;
}

export function buildOverrideMap(overrides) {
  const map = {};
  for (const row of overrides) {
    if (!map[row.module_code]) map[row.module_code] = {};
    map[row.module_code][row.action_code] = row.granted;
  }
  return map;
}

export const ROLE_COLOR = {
  "super admin": "success",
  admin: "warning",
  manager: "error",
  staff: "info",
  accounts: "secondary",
  viewer: "default",
  user: "default",
};

export const STATUS_VIEWS = [
  { value: "", label: "All Users" },
  { value: "true", label: "Active Users" },
  { value: "false", label: "Inactive Users" },
];

export function capitalize(value) {
  if (!value) return "—";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const initialState = {
  users: [],
  total: 0,
  page: 0,
  rowsPerPage: 10,
  searchTerm: "",
  roleFilter: "",
  activeFilter: "",
  availableRoles: [],
  tableLoading: false,
  actionLoading: {},

  selectedUser: null,
  detailTab: 0,

  formOpen: false,
  currentUser: null,
  formName: "",
  formEmail: "",
  formRole: "",
  formActive: true,
  formPassword: "",
  formSubmitting: false,

  resetOpen: false,
  resetPwdValue: "",
  resetPwdSubmitting: false,

  roleMap: {},
  overrides: {},
  catalogModules: [],
  catalogActions: [],
  permLoading: false,

  deleteDialogOpen: false,
  userToDelete: null,
};

export function reducer(state, action) {
  switch (action.type) {
    case "SET":
      return { ...state, ...action.payload };
    case "SET_USERS": {
      const selected = state.selectedUser
        ? action.users.find((u) => u.id === state.selectedUser.id) ||
          state.selectedUser
        : null;
      return {
        ...state,
        users: action.users,
        total: action.total,
        selectedUser: selected,
      };
    }
    case "SET_ACTION_LOADING":
      return {
        ...state,
        actionLoading: { ...state.actionLoading, [action.id]: action.value },
      };
    case "OPTIMISTIC_TOGGLE":
    case "REVERT_TOGGLE": {
      const active =
        action.type === "OPTIMISTIC_TOGGLE" ? action.active : !action.active;
      return {
        ...state,
        users: state.users.map((u) =>
          u.id === action.id ? { ...u, active } : u,
        ),
        selectedUser:
          state.selectedUser?.id === action.id
            ? { ...state.selectedUser, active }
            : state.selectedUser,
      };
    }
    case "SET_OVERRIDE": {
      const modOverrides = { ...(state.overrides[action.mod] || {}) };
      if (action.granted === null) delete modOverrides[action.action];
      else modOverrides[action.action] = action.granted;
      return {
        ...state,
        overrides: { ...state.overrides, [action.mod]: modOverrides },
      };
    }
    case "SELECT_USER":
      return {
        ...state,
        selectedUser: action.user,
        detailTab: 0,
        roleMap: {},
        overrides: {},
      };
    case "CLOSE_DETAIL":
      return {
        ...state,
        selectedUser: null,
        detailTab: 0,
        roleMap: {},
        overrides: {},
      };
    case "OPEN_FORM": {
      const user = action.user;
      const defaultRole = state.availableRoles.find((r) => r.name === "viewer");
      return {
        ...state,
        formOpen: true,
        currentUser: user || null,
        formName: user?.name || "",
        formEmail: user?.email || "",
        formRole: user?.role_id || defaultRole?.id || "",
        formActive: user?.active ?? true,
        formPassword: "",
      };
    }
    case "CLOSE_FORM":
      return {
        ...state,
        formOpen: false,
        currentUser: null,
        formName: "",
        formEmail: "",
        formRole: "",
        formActive: true,
        formPassword: "",
      };
    case "OPEN_RESET":
      return { ...state, resetOpen: true, resetPwdValue: "" };
    case "CLOSE_RESET":
      return { ...state, resetOpen: false, resetPwdValue: "" };
    default:
      return state;
  }
}
