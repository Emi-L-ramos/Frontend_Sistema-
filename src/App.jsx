// src/App.jsx

import {
    lazy,
    Suspense,
} from "react";

import {
    BrowserRouter as Router,
    Navigate,
    Route,
    Routes,
} from "react-router-dom";

import {
    AuthProvider,
} from "./context/AuthContext";

import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";

import "./App.css";


const Dashboard = lazy(() =>
    import("./pages/dashboard/dashboard")
);

const PlanEstudioForm = lazy(() =>
    import("./pages/plan_studio/PlanEstudioForm")
);

const VerPlanEstudio = lazy(() =>
    import("./pages/plan_studio/VerPlanEstudio")
);

const ExamenTeoricoPage = lazy(() =>
    import(
        "./pages/examen_teorico/ExamenTeoricoPage"
    )
);

const ExamenTeoricoEstudiante = lazy(() =>
    import(
        "./pages/examen_teorico/ExamenTeoricoEstudiante"
    )
);

function App() {
    return (
        <AuthProvider>
            <Router>
                <Suspense
                    fallback={
                        <div className="cargando-pagina">
                            Cargando...
                        </div>
                    }
                >
                    <Routes>
                        <Route
                            path="/login"
                            element={<LoginPage />}
                        />

                        <Route
                            path="/"
                            element={
                                <Navigate
                                    to="/login"
                                    replace
                                />
                            }
                        />

                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/matricula"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "examen-teorico"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                    ]}
                                >
                                    <ExamenTeoricoPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/recibos"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/solvencia"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/perfiles"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/usuarios"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "plan-estudio"
                            }
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "plan-estudio/"
                                + "editar/:id"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                    ]}
                                >
                                    <PlanEstudioForm />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "plan-estudio/ver"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                    ]}
                                >
                                    <VerPlanEstudio />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "plan-estudio/nuevo"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                    ]}
                                >
                                    <PlanEstudioForm />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/instructores"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "configuraciones"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/estudiantes"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/calendario"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/asistencia"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                        "instructor",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/notas"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        {/*
                            Reportes se muestra dentro de
                            Dashboard para conservar el sidebar.
                        */}
                        <Route
                            path="/dashboard/reportes"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        {/*
                            Certificados se muestra dentro de
                            Dashboard para conservar el sidebar.
                        */}
                        <Route
                            path="/dashboard/certificados"
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "admin",
                                        "administrador",
                                        "secretaria",
                                    ]}
                                >
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path={
                                "/dashboard/"
                                + "mi-examen-teorico"
                            }
                            element={
                                <ProtectedRoute
                                    rolesPermitidos={[
                                        "estudiante",
                                    ]}
                                >
                                    <ExamenTeoricoEstudiante />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/dashboard/auditoria"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="*"
                            element={
                                <Navigate
                                    to="/login"
                                    replace
                                />
                            }
                        />
                    </Routes>
                </Suspense>
            </Router>
        </AuthProvider>
    );
}


export default App;