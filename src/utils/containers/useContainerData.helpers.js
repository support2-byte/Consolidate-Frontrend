import { DEFAULT_FORM_DATA } from "../../constants/containers";

const initialFilters = {
  container_number: "",
  container_size: "",
  container_type: "",
  owner_type: "",
  status: "",
  eta_status: "",
  location: "",
};

export const initialDataState = {
  filters: initialFilters,
  currentPage: 1,
  rowsPerPage: 50,
  totalCount: 0,
  sizes: [],
  types: [],
  ownershipTypes: [],
  filterPlace: [],
  containers: [],
  allContainers: [],
};

export const initialFormState = {
  openAddModal: false,
  isEditing: false,
  editingContainer: null,
  formData: DEFAULT_FORM_DATA,
};

export const initialHistoryState = {
  openHistoryModal: false,
  selectedContainerNo: null,
  historyCid: "",
  usageHistory: [],
  unassignedOrders: [],
  activeHistoryTab: 0,
};

export const initialUIState = {
  loadingContainers: false,
  loadingForm: false,
  loadingReturned: {},
  loadingOptions: false,
  loadingHistory: false,
  loadingUnassigned: false,
  generatingPDF: false,
  error: null,
  editingId: null,
  tempData: {
    current_status: "",
    status: "",
    location: "",
    jobStatus: "",
    eta: "",
    etaOriginal: "",
  },
};

export const dataReducer = (state, action) => {
  switch (action.type) {
    case "SET_FILTER":
      return {
        ...state,
        filters: { ...state.filters, [action.field]: action.value },
        currentPage: 1,
      };
    case "CLEAR_FILTERS":
      return {
        ...state,
        filters: initialFilters,
        currentPage: 1,
      };
    case "SET_PAGE":
      return { ...state, currentPage: action.page };
    case "SET_ROWS_PER_PAGE":
      return { ...state, rowsPerPage: action.rows, currentPage: 1 };
    case "SET_TOTAL_COUNT":
      return { ...state, totalCount: action.count };
    case "SET_OPTIONS":
      return {
        ...state,
        sizes: action.sizes,
        types: action.types,
        ownershipTypes: action.ownershipTypes,
        filterPlace: action.filterPlace,
      };
    case "SET_ALL_CONTAINERS":
      return { ...state, allContainers: action.containers };
    case "SET_FILTERED_CONTAINERS":
      return {
        ...state,
        containers: action.containers,
        totalCount: action.totalCount,
      };
    default:
      return state;
  }
};

export const formReducer = (state, action) => {
  switch (action.type) {
    case "OPEN_ADD_MODAL":
      return { ...state, openAddModal: true };
    case "CLOSE_ADD_MODAL":
      return {
        ...state,
        openAddModal: false,
        isEditing: false,
        editingContainer: null,
        formData: DEFAULT_FORM_DATA,
      };
    case "SET_EDITING":
      return {
        ...state,
        isEditing: true,
        editingContainer: action.container,
        formData: action.formData,
        openAddModal: true,
      };
    case "UPDATE_FORM":
      if (state.formData[action.field] === action.value) {
        return state;
      }
      return {
        ...state,
        formData: { ...state.formData, [action.field]: action.value },
      };
    case "RESET_FORM":
      return {
        ...state,
        isEditing: false,
        editingContainer: null,
        formData: DEFAULT_FORM_DATA,
        openAddModal: false,
      };
    default:
      return state;
  }
};

export const historyReducer = (state, action) => {
  switch (action.type) {
    case "OPEN_HISTORY":
      return {
        ...state,
        openHistoryModal: true,
        selectedContainerNo: action.containerNumber,
        historyCid: action.cid,
        activeHistoryTab: 0,
        unassignedOrders: [],
        usageHistory: [],
      };
    case "CLOSE_HISTORY":
      return {
        ...state,
        openHistoryModal: false,
        selectedContainerNo: null,
        historyCid: "",
        usageHistory: [],
        unassignedOrders: [],
        activeHistoryTab: 0,
      };
    case "SET_USAGE_HISTORY":
      return { ...state, usageHistory: action.history };
    case "SET_UNASSIGNED_ORDERS":
      return { ...state, unassignedOrders: action.orders };
    case "SET_ACTIVE_TAB":
      return { ...state, activeHistoryTab: action.tab };
    default:
      return state;
  }
};

export const uiReducer = (state, action) => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, [action.key]: action.value };
    case "SET_LOADING_RETURNED":
      return {
        ...state,
        loadingReturned: {
          ...state.loadingReturned,
          [action.cid]: action.value,
        },
      };
    case "SET_ERROR":
      return { ...state, error: action.error };
    case "START_QUICK_EDIT":
      return {
        ...state,
        editingId: action.cid,
        tempData: action.tempData,
      };
    case "CANCEL_QUICK_EDIT":
      return {
        ...state,
        editingId: null,
        tempData: {
          current_status: "",
          status: "",
          location: "",
          jobStatus: "",
          eta: "",
          etaOriginal: "",
        },
      };
    case "UPDATE_TEMP_DATA":
      return {
        ...state,
        tempData: { ...state.tempData, [action.field]: action.value },
      };
    case "SET_GENERATING_PDF":
      return { ...state, generatingPDF: action.value };
    default:
      return state;
  }
};

export const dataActions = {
  setFilter: (field, value) => ({ type: "SET_FILTER", field, value }),
  clearFilters: () => ({ type: "CLEAR_FILTERS" }),
  setPage: (page) => ({ type: "SET_PAGE", page }),
  setRowsPerPage: (rows) => ({ type: "SET_ROWS_PER_PAGE", rows }),
  setTotalCount: (count) => ({ type: "SET_TOTAL_COUNT", count }),
  setOptions: (sizes, types, ownershipTypes, filterPlace) => ({
    type: "SET_OPTIONS",
    sizes,
    types,
    ownershipTypes,
    filterPlace,
  }),
  setAllContainers: (containers) => ({
    type: "SET_ALL_CONTAINERS",
    containers,
  }),
  setFilteredContainers: (containers, totalCount) => ({
    type: "SET_FILTERED_CONTAINERS",
    containers,
    totalCount,
  }),
};

export const formActions = {
  openAddModal: () => ({ type: "OPEN_ADD_MODAL" }),
  closeAddModal: () => ({ type: "CLOSE_ADD_MODAL" }),
  setEditing: (container, formData) => ({
    type: "SET_EDITING",
    container,
    formData,
  }),
  updateForm: (field, value) => ({ type: "UPDATE_FORM", field, value }),
  resetForm: () => ({ type: "RESET_FORM" }),
};

export const historyActions = {
  openHistory: (cid, containerNumber) => ({
    type: "OPEN_HISTORY",
    cid,
    containerNumber,
  }),
  closeHistory: () => ({ type: "CLOSE_HISTORY" }),
  setUsageHistory: (history) => ({ type: "SET_USAGE_HISTORY", history }),
  setUnassignedOrders: (orders) => ({ type: "SET_UNASSIGNED_ORDERS", orders }),
  setActiveTab: (tab) => ({ type: "SET_ACTIVE_TAB", tab }),
};

export const uiActions = {
  setLoading: (key, value) => ({ type: "SET_LOADING", key, value }),
  setLoadingReturned: (cid, value) => ({
    type: "SET_LOADING_RETURNED",
    cid,
    value,
  }),
  setError: (error) => ({ type: "SET_ERROR", error }),
  startQuickEdit: (cid, tempData) => ({
    type: "START_QUICK_EDIT",
    cid,
    tempData,
  }),
  cancelQuickEdit: () => ({ type: "CANCEL_QUICK_EDIT" }),
  updateTempData: (field, value) => ({
    type: "UPDATE_TEMP_DATA",
    field,
    value,
  }),
  setGeneratingPDF: (value) => ({ type: "SET_GENERATING_PDF", value }),
};
