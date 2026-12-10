import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AppProvider } from "./context/AppContext";
import { LoadingProvider } from "./context/LoadingContext";
import { router } from "./router";

ReactDOM.createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <AppProvider>
      <LoadingProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
          <ToastContainer stacked position="bottom-right" theme="dark" />
        </ThemeProvider>
      </LoadingProvider>
    </AppProvider>
  </AuthProvider>,
);
