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

export const initialState = {
  users: [],
  total: 0,
  page: 0,
  rowsPerPage: 10,
  orderBy: "name",
  order: "asc",
  searchTerm: "",
  roleFilter: "",
  activeFilter: "",
  availableRoles: [],
  tableLoading: false,
  actionLoading: {},

  dialogOpen: false,
  currentUser: null,
  tabValue: 0,
  formName: "",
  formEmail: "",
  formRole: "",
  formActive: true,
  formPassword: "",
  formSubmitting: false,
  resetPwdValue: "",
  resetPwdSubmitting: false,

  roleMap: {},
  overrides: {},
  catalogModules: [],
  catalogActions: [],
  permLoading: false,

  viewDialogOpen: false,
  viewUser: null,
  viewRoleMap: {},
  viewOverrideMap: {},
  viewRoleName: "—",
  viewLoading: false,

  deleteDialogOpen: false,
  userToDelete: null,
};

export function reducer(state, action) {
  switch (action.type) {
    case "SET":
      return { ...state, ...action.payload };
    case "SET_ACTION_LOADING":
      return {
        ...state,
        actionLoading: { ...state.actionLoading, [action.id]: action.value },
      };
    case "OPTIMISTIC_TOGGLE": {
      const users = state.users.map((u) =>
        u.id === action.id ? { ...u, active: action.active } : u,
      );
      return { ...state, users };
    }
    case "REVERT_TOGGLE": {
      const users = state.users.map((u) =>
        u.id === action.id ? { ...u, active: !action.active } : u,
      );
      return { ...state, users };
    }
    case "SET_OVERRIDE":
      return {
        ...state,
        overrides: {
          ...state.overrides,
          [action.mod]: {
            ...(state.overrides[action.mod] || {}),
            [action.action]: action.granted,
          },
        },
      };
    case "CLOSE_DIALOG":
      return {
        ...state,
        dialogOpen: false,
        currentUser: null,
        tabValue: 0,
        roleMap: {},
        overrides: {},
        resetPwdValue: "",
        formName: "",
        formEmail: "",
        formRole: "",
        formActive: true,
        formPassword: "",
      };
    case "OPEN_DIALOG": {
      const user = action.user;
      const defaultRole = state.availableRoles.find((r) => r.name === "viewer");
      return {
        ...state,
        dialogOpen: true,
        currentUser: user || null,
        tabValue: 0,
        formName: user?.name || "",
        formEmail: user?.email || "",
        formRole: user?.role_id || defaultRole?.id || "",
        formActive: user?.active ?? true,
        formPassword: "",
        resetPwdValue: "",
      };
    }
    default:
      return state;
  }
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
