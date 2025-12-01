import {
  BaseRouteProvider,
  BrowserRouter,
  LandingPage,
  Navigate,
  Route,
  Routes,
  __toESM,
  require_client,
  require_jsx_runtime,
  require_react,
  useBaseRoute,
  useNavigate
} from "../../chunk-3AAXHUIV.js";

// src/frontend/index.dev.tsx
var import_client = __toESM(require_client(), 1);

// src/frontend/hooks/useAuth.ts
var import_react = __toESM(require_react(), 1);
var useAuth = () => {
  const [auth, setAuth] = (0, import_react.useState)({
    isAuthenticated: false,
    user: null,
    token: null
  });
  (0, import_react.useEffect)(() => {
    const storedAuth = localStorage.getItem("indra-auth");
    if (storedAuth) {
      const authData = JSON.parse(storedAuth);
      setAuth(authData);
    }
  }, []);
  const login = (userData, token, refreshToken, idToken) => {
    const newAuth = {
      isAuthenticated: true,
      user: userData,
      token,
      refreshToken,
      idToken
    };
    setAuth(newAuth);
    localStorage.setItem("indra-auth", JSON.stringify(newAuth));
  };
  const logout = () => {
    setAuth({ isAuthenticated: false, user: null, token: null });
    localStorage.removeItem("indra-auth");
  };
  return {
    auth,
    login,
    logout,
    setAuth
  };
};

// src/frontend/pages/AuthPage.tsx
var import_react5 = __toESM(require_react(), 1);

// src/frontend/components/Auth/AuthTabs.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
console.log("HelloAuthTabs");
var AuthTabs = ({ showLogin, onTabChange }) => {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "auth-tabs", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        className: `tab ${showLogin ? "active" : ""}`,
        onClick: () => onTabChange(true),
        children: "Login"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        className: `tab ${!showLogin ? "active" : ""}`,
        onClick: () => onTabChange(false),
        children: "Sign Up"
      }
    )
  ] });
};

// src/frontend/components/Auth/AuthFooter.tsx
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
var AuthFooter = ({ showLogin, onSwitchMode }) => {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "auth-footer", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
    showLogin ? "Don't have an account?" : "Already have an account?",
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "button",
      {
        type: "button",
        onClick: onSwitchMode,
        className: "auth-switch-btn",
        children: showLogin ? "Sign Up" : "Sign In"
      }
    )
  ] }) });
};

// src/frontend/components/Auth/ApiUrlInput.tsx
var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
var ApiUrlInput = ({
  apiUrl,
  onTestConnection,
  testingConnection
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "form-group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("label", { children: "API Status:" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "10px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          onClick: onTestConnection,
          disabled: testingConnection || !apiUrl,
          className: "test-api-btn",
          children: testingConnection ? "Testing..." : "Test API Connection"
        }
      ),
      apiUrl && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("small", { style: { color: "#666", fontSize: "12px" }, children: [
        "API URL: ",
        apiUrl
      ] })
    ] })
  ] });
};

// src/frontend/components/Auth/LoginForm.tsx
var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
var LoginForm = ({
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  loading
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("form", { onSubmit, className: "auth-form", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "form-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("label", { children: "Email Address" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "input",
        {
          type: "email",
          value: email,
          onChange: (e) => onEmailChange(e.target.value),
          placeholder: "Enter your email",
          required: true
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "form-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("label", { children: "Password" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "input",
        {
          type: "password",
          value: password,
          onChange: (e) => onPasswordChange(e.target.value),
          placeholder: "Enter your password",
          required: true,
          minLength: 6
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { className: "password-hint", children: "Password must be at least 6 characters long" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      "button",
      {
        type: "submit",
        disabled: loading,
        className: "auth-submit-btn",
        children: loading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "loading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "spinner" }),
          "Signing in..."
        ] }) : "Sign In"
      }
    )
  ] });
};

// src/frontend/components/Auth/SignupForm.tsx
var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
var SignupForm = ({
  name,
  email,
  password,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  loading
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("form", { onSubmit, className: "auth-form", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "form-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: "Full Name" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "input",
        {
          type: "text",
          value: name,
          onChange: (e) => onNameChange(e.target.value),
          placeholder: "Enter your full name",
          required: true
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "form-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: "Email Address" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "input",
        {
          type: "email",
          value: email,
          onChange: (e) => onEmailChange(e.target.value),
          placeholder: "Enter your email",
          required: true
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "form-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: "Password" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "input",
        {
          type: "password",
          value: password,
          onChange: (e) => onPasswordChange(e.target.value),
          placeholder: "Enter your password",
          required: true,
          minLength: 6
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { className: "password-hint", children: "Password must be at least 6 characters long" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "button",
      {
        type: "submit",
        disabled: loading,
        className: "auth-submit-btn",
        children: loading ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "loading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "spinner" }),
          "Creating account..."
        ] }) : "Create Account"
      }
    )
  ] });
};

// src/frontend/components/Auth/ConfirmationForm.tsx
var import_jsx_runtime6 = __toESM(require_jsx_runtime(), 1);
var ConfirmationForm = ({
  email,
  confirmationCode,
  onConfirmationCodeChange,
  onSubmit,
  onResendCode,
  onBackToLogin,
  loading
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "auth-container", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "auth-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "auth-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("h1", { children: "Confirm Your Account" }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { children: "Enter the confirmation code sent to your email" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("form", { onSubmit, className: "auth-form", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { children: "Email" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "input",
          {
            type: "email",
            value: email,
            disabled: true,
            className: "api-url-input"
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "form-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { children: "Confirmation Code" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "input",
          {
            type: "text",
            value: confirmationCode,
            onChange: (e) => onConfirmationCodeChange(e.target.value),
            placeholder: "Enter 6-digit code",
            required: true,
            maxLength: 6
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "button",
          {
            type: "button",
            onClick: onResendCode,
            disabled: loading,
            className: "auth-switch-btn resend-code-btn",
            children: "Resend Code"
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "submit",
          disabled: loading,
          className: "auth-submit-btn",
          children: loading ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "loading", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "spinner" }),
            "Confirming..."
          ] }) : "Confirm Account"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "auth-footer", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      "button",
      {
        type: "button",
        onClick: onBackToLogin,
        className: "auth-switch-btn",
        children: "Back to Sign In"
      }
    ) })
  ] }) });
};

// src/frontend/hooks/useApi.ts
var import_react2 = __toESM(require_react(), 1);

// src/frontend/config.ts
var getApiUrl = () => {
  if (typeof window !== "undefined" && window.INDRA_CONFIG?.API_URL) {
    return window.INDRA_CONFIG.API_URL;
  }
  if (true) {
    return "http://localhost:3000";
  }
  return "";
};

// src/frontend/hooks/useApi.ts
var useApi = () => {
  const [apiUrl] = (0, import_react2.useState)(() => {
    const injectedUrl = getApiUrl();
    if (injectedUrl)
      return injectedUrl;
    if (true) {
      return "http://localhost:3000";
    }
    return "";
  });
  const [testingConnection, setTestingConnection] = (0, import_react2.useState)(false);
  const testApiConnection = async () => {
    if (!apiUrl) {
      throw new Error("API URL is not configured");
    }
    setTestingConnection(true);
    try {
      const testUrl = `${apiUrl.replace(/\/$/, "")}/auth/login`;
      console.log("Testing API connection to:", testUrl);
      const response = await fetch(testUrl, {
        method: "OPTIONS",
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "Content-Type"
        }
      });
      console.log("API test response status:", response.status);
      if (response.status === 200) {
        return "\u2705 API is reachable! CORS is configured correctly.";
      } else {
        return `\u26A0\uFE0F API responded with status: ${response.status}. The API might be reachable but CORS configuration may be incorrect.`;
      }
    } catch (error) {
      console.error("API test error:", error);
      throw new Error("\u274C API is not reachable. Please check the deployment status.");
    } finally {
      setTestingConnection(false);
    }
  };
  return {
    apiUrl,
    testingConnection,
    testApiConnection
  };
};

// src/frontend/hooks/useAuthOperations.ts
var import_react3 = __toESM(require_react(), 1);
var useAuthOperations = () => {
  const [formData, setFormData] = (0, import_react3.useState)({
    email: "",
    password: "",
    name: ""
  });
  const [loading, setLoading] = (0, import_react3.useState)(false);
  const [message, setMessage] = (0, import_react3.useState)("");
  const handleAuth = async (apiUrl, showLogin, onLoginSuccess, onSignupSuccess) => {
    console.log("handleAuth called with:", { apiUrl, showLogin, formData });
    if (!apiUrl) {
      setMessage("Please enter your API URL");
      return;
    }
    if (!formData.email || !formData.password) {
      setMessage("Please fill in all required fields");
      return;
    }
    if (!showLogin && !formData.name) {
      setMessage("Please enter your name");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setMessage("Please enter a valid email address");
      return;
    }
    if (formData.password.length < 6) {
      setMessage("Password must be at least 6 characters long");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const endpoint = showLogin ? "login" : "signup";
      const url = `${apiUrl.replace(/\/$/, "")}/auth/${endpoint}`;
      console.log("Making request to:", url);
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });
      console.log("Response status:", response.status);
      if (response.ok) {
        const data = await response.json();
        console.log("Response data:", data);
        if (showLogin) {
          onLoginSuccess(data);
          setFormData({ email: "", password: "", name: "" });
        } else {
          onSignupSuccess(data);
        }
      } else {
        const data = await response.json();
        console.log("Error response:", data);
        setMessage(`Error: ${data.error || "Authentication failed"}`);
      }
    } catch (error) {
      console.error("Network error:", error);
      setMessage("Network error: Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  };
  return {
    formData,
    setFormData,
    loading,
    setLoading,
    message,
    setMessage,
    handleAuth
  };
};

// src/frontend/hooks/useUsageOperations.ts
var import_react4 = __toESM(require_react(), 1);
var useUsageOperations = () => {
  const [userId, setUserId] = (0, import_react4.useState)("");
  const [userUsage, setUserUsage] = (0, import_react4.useState)(null);
  const [userCosts, setUserCosts] = (0, import_react4.useState)(null);
  const [loading, setLoading] = (0, import_react4.useState)(false);
  const [message, setMessage] = (0, import_react4.useState)("");
  const getUserUsage = async (apiUrl) => {
    if (!apiUrl || !userId) {
      setMessage("Please enter both API URL and User ID");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const [usageResponse, costsResponse] = await Promise.all([
        fetch(`${apiUrl.replace(/\/$/, "")}/usage/${userId}`),
        fetch(`${apiUrl.replace(/\/$/, "")}/costs/${userId}`)
      ]);
      if (usageResponse.ok) {
        const data = await usageResponse.json();
        setUserUsage(data);
        setMessage("Usage data loaded successfully!");
      } else {
        const error = await usageResponse.json();
        setMessage(`Error: ${error.error}`);
        setUserUsage(null);
      }
      if (costsResponse.ok) {
        const costsData = await costsResponse.json();
        setUserCosts(costsData);
      } else {
        setUserCosts(null);
      }
    } catch (error) {
      setMessage("Failed to fetch usage data");
      setUserUsage(null);
      setUserCosts(null);
    } finally {
      setLoading(false);
    }
  };
  return {
    userId,
    setUserId,
    userUsage,
    setUserUsage,
    userCosts,
    setUserCosts,
    loading,
    setLoading,
    message,
    setMessage,
    getUserUsage
  };
};

// src/frontend/pages/AuthPage.tsx
var import_jsx_runtime7 = __toESM(require_jsx_runtime(), 1);
var AuthPage = () => {
  const { auth, login } = useAuth();
  const { apiUrl, testingConnection, testApiConnection } = useApi();
  const {
    formData,
    setFormData,
    loading,
    setLoading,
    message,
    setMessage,
    handleAuth
  } = useAuthOperations();
  const {
    message: usageMessage
  } = useUsageOperations();
  const navigate = useNavigate();
  const [showLogin, setShowLogin] = (0, import_react5.useState)(true);
  const [showConfirmation, setShowConfirmation] = (0, import_react5.useState)(false);
  const [pendingEmail, setPendingEmail] = (0, import_react5.useState)("");
  const [confirmationCode, setConfirmationCode] = (0, import_react5.useState)("");
  const handleLoginSuccess = (data) => {
    login(
      { userId: data.userId, email: data.email, name: data.name },
      data.token,
      data.refreshToken,
      data.idToken
    );
    setMessage("Login successful!");
    navigate("/dashboard");
  };
  const handleSignupSuccess = (data) => {
    if (data.needsConfirmation) {
      setPendingEmail(formData.email);
      setShowConfirmation(true);
      setMessage(data.message || "Please check your email for the confirmation code");
      setFormData({ ...formData, password: "" });
    } else {
      setMessage("Account created successfully! Please sign in.");
      setShowLogin(true);
      setFormData({ email: "", password: "", name: "" });
    }
  };
  const handleTestConnection = async () => {
    try {
      const result = await testApiConnection();
      setMessage(result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "An error occurred");
    }
  };
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    console.log("handleAuthSubmit called");
    await handleAuth(apiUrl, showLogin, handleLoginSuccess, handleSignupSuccess);
  };
  if (showConfirmation) {
    const handleConfirmation = async (e) => {
      e.preventDefault();
      if (!confirmationCode) {
        setMessage("Please enter the confirmation code");
        return;
      }
      setLoading(true);
      setMessage("");
      try {
        const url = `${apiUrl.replace(/\/$/, "")}/auth/confirm`;
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: pendingEmail,
            confirmationCode
          })
        });
        const data = await response.json();
        if (response.ok) {
          setMessage("Account confirmed successfully! You can now sign in.");
          setShowConfirmation(false);
          setShowLogin(true);
          setConfirmationCode("");
          setPendingEmail("");
          setFormData({ email: pendingEmail, password: "", name: "" });
        } else {
          setMessage(`Error: ${data.error || "Confirmation failed"}`);
        }
      } catch (error) {
        setMessage("Network error: Unable to confirm account");
      } finally {
        setLoading(false);
      }
    };
    const resendConfirmationCode = async () => {
      setLoading(true);
      setMessage("");
      try {
        const url = `${apiUrl.replace(/\/$/, "")}/auth/resend-confirmation`;
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: pendingEmail
          })
        });
        const data = await response.json();
        if (response.ok) {
          setMessage("Confirmation code sent successfully! Check your email.");
        } else {
          setMessage(`Error: ${data.error || "Failed to resend code"}`);
        }
      } catch (error) {
        setMessage("Network error: Unable to resend confirmation code");
      } finally {
        setLoading(false);
      }
    };
    return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      ConfirmationForm,
      {
        email: pendingEmail,
        confirmationCode,
        onConfirmationCodeChange: setConfirmationCode,
        onSubmit: handleConfirmation,
        onResendCode: resendConfirmationCode,
        onBackToLogin: () => {
          setShowConfirmation(false);
          setShowLogin(true);
          setConfirmationCode("");
          setPendingEmail("");
          setMessage("");
        },
        loading
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "auth-container", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "auth-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "auth-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h1", { children: "Indra" }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "button",
        {
          onClick: () => navigate("/"),
          style: {
            background: "none",
            border: "none",
            color: "#667eea",
            cursor: "pointer",
            textDecoration: "underline",
            marginTop: "10px"
          },
          children: "\u2190 Back to Home"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      ApiUrlInput,
      {
        apiUrl,
        onTestConnection: handleTestConnection,
        testingConnection
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(AuthTabs, { showLogin, onTabChange: setShowLogin }),
    showLogin ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      LoginForm,
      {
        email: formData.email,
        password: formData.password,
        onEmailChange: (email) => setFormData({ ...formData, email }),
        onPasswordChange: (password) => setFormData({ ...formData, password }),
        onSubmit: handleAuthSubmit,
        loading
      }
    ) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      SignupForm,
      {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        onNameChange: (name) => setFormData({ ...formData, name }),
        onEmailChange: (email) => setFormData({ ...formData, email }),
        onPasswordChange: (password) => setFormData({ ...formData, password }),
        onSubmit: handleAuthSubmit,
        loading
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      AuthFooter,
      {
        showLogin,
        onSwitchMode: () => {
          setShowLogin(!showLogin);
          setMessage("");
        }
      }
    ),
    (message || usageMessage) && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      "div",
      {
        className: `auth-message ${(message || usageMessage).includes("Error") ? "error" : "success"}`,
        children: message || usageMessage
      }
    )
  ] }) });
};

// src/frontend/components/Dashboard/Header.tsx
var import_jsx_runtime8 = __toESM(require_jsx_runtime(), 1);
var Header = ({ userName, userEmail, onLogout }) => {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "header", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h1", { children: "Indra Social Network Dashboard" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "user-info", children: [
      "Welcome, ",
      userName,
      " (",
      userEmail,
      ")",
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("button", { onClick: onLogout, className: "logout-button", children: "Logout" })
    ] })
  ] });
};

// src/frontend/hooks/useCostProcessing.ts
var import_react6 = __toESM(require_react(), 1);
var useCostProcessing = () => {
  const [triggerLoading, setTriggerLoading] = (0, import_react6.useState)(false);
  const [triggerMessage, setTriggerMessage] = (0, import_react6.useState)("");
  const triggerCostProcessing = async (apiUrl, token) => {
    if (!apiUrl || !token) {
      setTriggerMessage("Please ensure you are logged in and API URL is set");
      return;
    }
    setTriggerLoading(true);
    setTriggerMessage("");
    try {
      const url = `${apiUrl.replace(/\/$/, "")}/costs/process`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setTriggerMessage(`\u2705 ${data.message} (Job ID: ${data.jobId})`);
      } else {
        setTriggerMessage(`\u274C Error: ${data.error}`);
      }
    } catch (error) {
      setTriggerMessage("\u274C Failed to trigger cost processing - check API URL");
    } finally {
      setTriggerLoading(false);
    }
  };
  return {
    triggerLoading,
    setTriggerLoading,
    triggerMessage,
    setTriggerMessage,
    triggerCostProcessing
  };
};

// src/frontend/components/Dashboard/UsageDisplay.tsx
var import_jsx_runtime9 = __toESM(require_jsx_runtime(), 1);
var formatBytes = (bytes) => {
  if (bytes === 0)
    return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};
var formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
};
var UsageDisplay = ({
  userId,
  onUserIdChange,
  onGetUserUsage,
  userUsage,
  userCosts,
  loading
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "usage-section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { children: "Get User Usage & Billing" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "form-group", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("label", { children: "User ID:" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        "input",
        {
          type: "text",
          value: userId,
          onChange: (e) => onUserIdChange(e.target.value),
          placeholder: "Enter user ID to query"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { onClick: onGetUserUsage, disabled: loading, children: loading ? "Loading..." : "Get Usage" }),
    userUsage && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "billing-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("h3", { children: [
        "Usage for ",
        userUsage.userId
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "usage-metrics", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Posts:" }),
          " ",
          userUsage.usage.posts
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Storage:" }),
          " ",
          formatBytes(userUsage.usage.storage)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "API Calls:" }),
          " ",
          userUsage.usage.apiCalls
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Messages:" }),
          " ",
          userUsage.usage.messages
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h4", { children: "Billing Information" }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "billing-metrics", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Base Charges:" }),
          " ",
          formatCurrency(userUsage.billing.baseCharges)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric total", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Total Charges (with 10% fee):" }),
          " ",
          formatCurrency(userUsage.billing.totalCharges)
        ] })
      ] })
    ] }),
    userCosts && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "billing-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("h3", { children: [
        "AWS Costs for ",
        userCosts.userId
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "billing-metrics", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Total AWS Costs:" }),
          " ",
          formatCurrency(userCosts.totalCost)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Indra Fee (10%):" }),
          " ",
          formatCurrency(userCosts.indraFee)
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric total", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: "Total with Fee:" }),
          " ",
          formatCurrency(userCosts.totalWithFee)
        ] })
      ] }),
      userCosts.costByService && Object.keys(userCosts.costByService).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h4", { children: "Costs by Service" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "usage-metrics", children: Object.entries(userCosts.costByService).map(([service, cost]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "metric", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("strong", { children: [
            service,
            ":"
          ] }),
          " ",
          formatCurrency(cost)
        ] }, service)) })
      ] })
    ] })
  ] });
};

// src/frontend/components/Dashboard/CostProcessing.tsx
var import_jsx_runtime10 = __toESM(require_jsx_runtime(), 1);
var CostProcessing = ({
  onTriggerCostProcessing,
  triggerLoading,
  triggerMessage,
  hasToken
}) => {
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "usage-section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { children: "Manual Cost Processing" }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { children: "Trigger the AWS cost collection job manually. This normally runs daily at 2 AM." }),
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "form-group", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
      "button",
      {
        onClick: onTriggerCostProcessing,
        disabled: triggerLoading || !hasToken,
        className: "trigger-button",
        children: triggerLoading ? "\u{1F504} Triggering..." : "\u{1F680} Trigger Cost Processing"
      }
    ) }),
    triggerMessage && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: triggerMessage.includes("\u2705") ? "success" : "error", children: triggerMessage })
  ] });
};

// src/frontend/pages/DashboardPage.tsx
var import_jsx_runtime11 = __toESM(require_jsx_runtime(), 1);
var DashboardPage = () => {
  const { auth, logout } = useAuth();
  const { apiUrl, testingConnection, testApiConnection } = useApi();
  const {
    userId,
    setUserId,
    userUsage,
    setUserUsage,
    userCosts,
    setUserCosts,
    loading,
    setLoading,
    message,
    setMessage,
    getUserUsage
  } = useUsageOperations();
  const {
    triggerLoading,
    setTriggerLoading,
    triggerMessage,
    setTriggerMessage,
    triggerCostProcessing
  } = useCostProcessing();
  const handleTestConnection = async () => {
    try {
      const result = await testApiConnection();
      setMessage(result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "An error occurred");
    }
  };
  const handleGetUserUsage = () => {
    getUserUsage(apiUrl);
  };
  const handleTriggerCostProcessing = () => {
    triggerCostProcessing(apiUrl, auth.token);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "container", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      Header,
      {
        userName: auth.user?.name || "",
        userEmail: auth.user?.email || "",
        onLogout: logout
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      ApiUrlInput,
      {
        apiUrl,
        onTestConnection: handleTestConnection,
        testingConnection
      }
    ),
    (message || triggerMessage) && /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: (message || triggerMessage).includes("Error") ? "error" : "success", children: message || triggerMessage }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      UsageDisplay,
      {
        userId,
        onUserIdChange: setUserId,
        onGetUserUsage: handleGetUserUsage,
        userUsage,
        userCosts,
        loading
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      CostProcessing,
      {
        onTriggerCostProcessing: handleTriggerCostProcessing,
        triggerLoading,
        triggerMessage,
        hasToken: !!auth.token
      }
    )
  ] });
};

// src/frontend/App.tsx
var import_jsx_runtime12 = __toESM(require_jsx_runtime(), 1);
var App = () => {
  const { auth } = useAuth();
  const baseRoute = useBaseRoute();
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(BrowserRouter, { children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Routes, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Route,
      {
        path: `${baseRoute}/`,
        element: !auth.isAuthenticated ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(LandingPage, {}) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Navigate, { to: `${baseRoute}/dashboard`, replace: true })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Route,
      {
        path: `${baseRoute}/auth`,
        element: !auth.isAuthenticated ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(AuthPage, {}) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Navigate, { to: `${baseRoute}/dashboard`, replace: true })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      Route,
      {
        path: `${baseRoute}/dashboard`,
        element: auth.isAuthenticated ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(DashboardPage, {}) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Navigate, { to: `${baseRoute}/auth`, replace: true })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Route, { path: "*", element: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Navigate, { to: `${baseRoute}/`, replace: true }) })
  ] }) });
};

// src/frontend/index.dev.tsx
var import_jsx_runtime13 = __toESM(require_jsx_runtime(), 1);
import_client.default.createRoot(document.getElementById("root")).render(
  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(BaseRouteProvider, { baseRoute: "/src/frontend/index.dev.html", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(App, {}) })
);
