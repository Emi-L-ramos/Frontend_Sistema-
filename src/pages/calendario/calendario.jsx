import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  ShieldAlert,
  X,
  Ban,
  UnlockKeyhole,
  ScanSearch,
  Wrench,
  History,
  Trash2,
  Layers3,
} from "lucide-react";
import Swal from "sweetalert2";
import {
  FaCalendarAlt,
  FaCalendarCheck,
  FaClock as FaClockIcon,
  FaChalkboardTeacher,
  FaPlus,
  FaUserAlt,
  FaGraduationCap,
  FaClipboardList,
  FaFilter,
} from "react-icons/fa";
import { listarCitas, citasDeHoy, listarInstructores } from "../../api/calendario";
import {
  cancelarBloqueSuperadmin,
  eliminarBloqueSuperadmin,
  eliminarCitaSuperadmin,
  forzarDisponibilidadSuperadmin,
  detectarConflictosSuperadmin,
  repararEstadoCitaSuperadmin,
  obtenerHistorialCitaSuperadmin,
} from "../../api/calendarioSuperadmin";
import CalendarioForm from "../../components/calendarioForm.jsx";
import CalendarioEditarForm from "../../components/calendarioEditarForm.jsx";
import ModalExamenManual from "../../components/ModalExamenManual.jsx";
import ModalResultadoExamen from "../../components/ModalResultadoExamen.jsx";
import { useAuth } from "../../context/AuthContext";

const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DAYS = ["Dom","Lun","Mar","Mier","Jue","Vie","Sab"];
const INSTRUCTOR_COLORS = {
  1: "bg-slate-400 text-white",
  2: "bg-green-400 text-white",
  3: "bg-indigo-400 text-white",
  4: "bg-zinc-400 text-white",
  5: "bg-stone-400 text-white",
  6: "bg-gray-400 text-white",
};

function buildMonthCells(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    cells.push({
      day: d,
      dateStr: `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    });
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}

function normalizarBusqueda(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function filtrarPorEstudiante(lista, busqueda) {
  const terminos = normalizarBusqueda(busqueda)
    .split(/\s+/)
    .filter(Boolean);

  if (terminos.length === 0) {
    return lista;
  }

  return lista.filter((cita) => {
    const contenido = normalizarBusqueda(
      `${cita.estudiante_nombre ?? ""} ${
        cita.estudiante_cedula ?? ""
      }`
    );

    return terminos.every((termino) =>
      contenido.includes(termino)
    );
  });
}

export default function Calendario() {
  const { user } = useAuth();

  const rol = String(user?.rol || "").toLowerCase();
  const esAdmin = rol === "admin";
  const esSuperadmin = Boolean(user?.is_superuser);
  const esInstructor = rol === "instructor";
  const esEstudiante = rol === "estudiante";

  const examenPolicialPendiente = (cita) => {
    return (
      Boolean(cita?.es_examen) &&
      String(cita?.estado || "").toLowerCase() === "pendiente"
    );
  };

  const hoy = new Date();
  const [vy, setVy] = useState(hoy.getFullYear());
  const [vm, setVm] = useState(hoy.getMonth());
  const [filtroInstructor, setFiltroInstructor] = useState("all");
  const [busquedaEstudiante, setBusquedaEstudiante] = useState("");
  const [instructores, setInstructores] = useState([]);
  const [citas, setCitas] = useState([]);
  const [hoyCitas, setHoyCitas] = useState([]);
  const [diaSeleccionado, setDiaSeleccionado] = useState(null);
  const [modalNueva, setModalNueva] = useState(false);
  const [mostrarExamenes, setMostrarExamenes] = useState(false);
  const [modalExamen, setModalExamen] = useState(false);
  const [modalResultadoExamen, setModalResultadoExamen] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [citaSeleccionada, setCitaSeleccionada] = useState(null);
  const [modalSuperadmin, setModalSuperadmin] = useState(false);
  const [citaSuperadmin, setCitaSuperadmin] = useState(null);

  const cargar = async () => {
    const mes = `${vy}-${String(
      vm + 1
    ).padStart(2, "0")}`;

    try {
      const solicitudMes = listarCitas({
        mes,
        instructor: esInstructor
          ? undefined
          : filtroInstructor,
      });

      const solicitudHoy = esInstructor
        ? Promise.resolve([])
        : citasDeHoy();

      const [
        dataMes,
        dataHoy,
      ] = await Promise.all([
        solicitudMes,
        solicitudHoy,
      ]);

      setCitas(
        Array.isArray(dataMes)
          ? dataMes
          : dataMes.results || []
      );

      if (!esInstructor) {
        setHoyCitas(
          Array.isArray(dataHoy)
            ? dataHoy
            : dataHoy.results || []
        );
      }
    } catch (error) {
      console.error(
        'Error cargando calendario:',
        error
      );
    }
  };

  useEffect(() => { cargar(); }, [vy, vm, filtroInstructor]);

  useEffect(() => {
    if (!mostrarExamenes) return;
    const cerrarConEscape = (event) => {
      if (event.key === "Escape") setMostrarExamenes(false);
    };
    window.addEventListener("keydown", cerrarConEscape);
    return () => window.removeEventListener("keydown", cerrarConEscape);
  }, [mostrarExamenes]);

  useEffect(() => {
    if (!esInstructor) {
      listarInstructores()
        .then((d) => setInstructores(d.results || d))
        .catch(() => {});
    }
  }, [esInstructor]);

  const ejecutarAccionSuperadmin = async (accion, cita) => {
    setModalSuperadmin(false);

    try {
      if (accion === "cancelar_bloque") {
        const confirmar = await Swal.fire({
          title: "¿Cancelar bloque?",
          text: "Se cancelaran las clases pendientes de esta matri­cula. El historial se conservara¡.",
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Si­, cancelar bloque",
          cancelButtonText: "Volver",
        });
        if (!confirmar.isConfirmed) return;
        const resultado = await cancelarBloqueSuperadmin(cita.id);
        await Swal.fire("Bloque cancelado", resultado.message, "success");
        cargar();
        return;
      }

      if (accion === "eliminar_bloque" || accion === "eliminar_cita") {
        const esBloque = accion === "eliminar_bloque";
        const confirmar = await Swal.fire({
          title: esBloque ? "Eliminar bloque completo" : "Eliminar cita individual",
          text: esBloque
            ? "Esta accion eliminara¡ todas las clases regulares de la matra­cula y sus datos relacionados."
            : "Esta accion eliminara¡ la cita y sus datos relacionados.",
          input: "text",
          inputPlaceholder: "Escribe ELIMINAR",
          icon: "warning",
          showCancelButton: true,
          confirmButtonColor: "#dc2626",
          confirmButtonText: "Eliminar",
          cancelButtonText: "Cancelar",
          inputValidator: (valor) => (
            String(valor || "").trim().toUpperCase() === "ELIMINAR"
              ? undefined
              : "Debes escribir ELIMINAR para continuar."
          ),
        });
        if (!confirmar.isConfirmed) return;
        const resultado = esBloque
          ? await eliminarBloqueSuperadmin(cita.id)
          : await eliminarCitaSuperadmin(cita.id);
        await Swal.fire("Eliminado", resultado.message, "success");
        cargar();
        return;
      }

      if (accion === "forzar_disponibilidad") {
        const confirmar = await Swal.fire({
          title: "Forzar disponibilidad",
          text: "La cita se cancelara¡ para liberar el horario del instructor.",
          input: "textarea",
          inputLabel: "Motivo obligatorio",
          inputPlaceholder: "Describe por quÃ© se debe liberar este horario",
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "Liberar horario",
          cancelButtonText: "Cancelar",
          inputValidator: (valor) => !String(valor || "").trim() && "El motivo es obligatorio.",
        });
        if (!confirmar.isConfirmed) return;
        const resultado = await forzarDisponibilidadSuperadmin(cita.id, confirmar.value);
        await Swal.fire("Horario liberado", resultado.message, "success");
        cargar();
        return;
      }

      if (accion === "reparar_estado") {
        const estado = await Swal.fire({
          title: "Reparar estado de clase",
          input: "select",
          inputOptions: {
            pendiente: "Pendiente",
            completada: "Completada",
            inasistencia: "Inasistencia",
            reprogramada: "Reprogramada",
            cancelada: "Cancelada",
          },
          inputValue: cita.estado || "pendiente",
          showCancelButton: true,
          confirmButtonText: "Continuar",
          cancelButtonText: "Cancelar",
        });
        if (!estado.isConfirmed) return;

        const motivo = await Swal.fire({
          title: "Motivo de reparacion",
          input: "textarea",
          inputPlaceholder: "Explica por que se corrige el estado",
          showCancelButton: true,
          confirmButtonText: "Guardar estado",
          cancelButtonText: "Cancelar",
          inputValidator: (valor) => !String(valor || "").trim() && "El motivo es obligatorio.",
        });
        if (!motivo.isConfirmed) return;
        const resultado = await repararEstadoCitaSuperadmin(cita.id, estado.value, motivo.value);
        await Swal.fire("Estado actualizado", resultado.message, "success");
        cargar();
        return;
      }

      if (accion === "conflictos") {
        const resultado = await detectarConflictosSuperadmin(cita.id);
        const texto = resultado.cantidad
          ? resultado.conflictos.map((conflicto) => (
              `${conflicto.tipos.join(" y ")}: ${conflicto.cita.estudiante} Â· ` +
              `${conflicto.cita.hora_inicio}-${conflicto.cita.hora_fin}`
            )).join("\n")
          : "No se detectaron conflictos para esta cita.";
        await Swal.fire({
          title: "Conflictos del calendario",
          text: texto,
          icon: resultado.cantidad ? "warning" : "success",
        });
        return;
      }

      if (accion === "historial") {
        const resultado = await obtenerHistorialCitaSuperadmin(cita.id);
        const texto = resultado.results?.length
          ? resultado.results.map((item) => (
              `${new Date(item.fecha).toLocaleString("es-NI")} Â· ` +
              `${item.usuario}: ${item.accion}`
            )).join("\n")
          : "No hay cambios avanzados registrados para esta cita.";
        await Swal.fire({
          title: "Historial de cambios",
          text: texto,
          icon: "info",
        });
      }
    } catch (error) {
      await Swal.fire(
        "No se pudo completar la accion",
        error.message || "Ocurrio un error inesperado.",
        "error"
      );
    }
  };

  const cells = useMemo(() => buildMonthCells(vy, vm), [vy, vm]);
  const citasFiltradas = useMemo(
    () => filtrarPorEstudiante(
      citas,
      busquedaEstudiante
    ),
    [citas, busquedaEstudiante]
  );

  const hoyCitasFiltradas = useMemo(
    () => filtrarPorEstudiante(
      hoyCitas,
      busquedaEstudiante
    ),
    [hoyCitas, busquedaEstudiante]
  );

  const citasPorFecha = useMemo(() => {
      return citasFiltradas.reduce(
      (resultado, cita) => {
        const fecha = cita.fecha;

        if (!resultado[fecha]) {
          resultado[fecha] = [];
        }

        resultado[fecha].push(cita);

        return resultado;
      },
      {}
    );
  }, [citasFiltradas]);

  const goPrev = () => {
    if (vm === 0) {
      setVm(11);
      setVy((y) => y - 1);
    } else {
      setVm((m) => m - 1);
    }
  };

  const goNext = () => {
    if (vm === 11) {
      setVm(0);
      setVy((y) => y + 1);
    } else {
      setVm((m) => m + 1);
    }
  };

  const clasesMes = [...citasFiltradas].sort((a, b) =>
    a.fecha === b.fecha
      ? (a.hora_inicio || "").localeCompare(b.hora_inicio || "")
      : a.fecha.localeCompare(b.fecha)
  );

  {/*para vista admin*/}
  const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,"0")}-${String(hoy.getDate()).padStart(2,"0")}`;
  const en7Dias = new Date(hoy);
  en7Dias.setDate(hoy.getDate() + 7);
  const en7DiasStr = en7Dias.toISOString().slice(0, 10);

  const examenesProximos = citasFiltradas
    .filter(
      (c) =>
        c.es_examen &&
        String(c.estado || "").toLowerCase() === "pendiente" &&
        c.fecha >= hoyStr &&
        c.fecha <= en7DiasStr
    )
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const citasDelDiaSeleccionado = diaSeleccionado
    ? citasFiltradas.filter(
        (a) => a.fecha === diaSeleccionado
      )
    : [];

  const asignacionesPanelAdmin = diaSeleccionado
    ? citasDelDiaSeleccionado
    : hoyCitasFiltradas;

  const totalAsignacionesMes = citasFiltradas.length;

  const totalAsignacionesHoy = hoyCitasFiltradas.length;

  const instructoresConAsignaciones = new Set(
    citasFiltradas
      .map((c) => c.instructor)
      .filter(Boolean)
  ).size;

  const nombreFechaSeleccionada = diaSeleccionado
    ? new Date(diaSeleccionado + "T00:00:00").toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  {/*para vista instructor*/}
  const hoyCitasDesdeCitas = citas.filter((a) => a.fecha === hoyStr);

  const asignacionesPanelInstructor = diaSeleccionado
    ? citasDelDiaSeleccionado
    : clasesMes;

  const totalAsignacionesHoyInstructor = hoyCitasDesdeCitas.length;

  {/*para vista estudiante*/}
  const asignacionesPanelEstudiante = diaSeleccionado
    ? citasDelDiaSeleccionado
    : clasesMes;

  const totalAsignacionesHoyEstudiante = citas.filter(
    (a) => a.fecha === hoyStr
  ).length;

  const totalExamenesEstudiante = citas.filter(
    (a) => a.es_examen && a.fecha >= hoyStr
  ).length;

  /* ============== VISTA INSTRUCTOR ============== */
  if (esInstructor) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] px-4 py-5 md:px-8 lg:px-10">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-100">
                <FaCalendarAlt className="text-3xl" />
              </div>

              <div>
                <h1 className="text-4xl font-black tracking-tight text-slate-900">
                  Mi Calendario
                </h1>

                <p className="mt-2 text-base text-slate-500">
                  Consulta de clases, horarios y exÃ¡menes asignados.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModalExamen(true)}
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-orange-600 px-8 text-sm font-black text-white shadow-lg shadow-orange-600/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-700 md:w-auto"
            >
              <FaGraduationCap className="text-sm" />
              Examen Policial
            </button>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-blue-100 bg-blue-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
                    <FaCalendarCheck className="text-4xl" />
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-600">
                      Clases del mes
                    </p>

                    <p className="mt-2 text-4xl font-black text-blue-600">
                      {citas.length}
                    </p>

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Clases asignadas en el mes actual
                    </p>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -bottom-8 -right-6 text-blue-500 opacity-10">
                <FaCalendarCheck className="text-[125px]" />
              </div>
            </div>

            <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-emerald-100 bg-emerald-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                    <FaClockIcon className="text-4xl" />
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-600">
                      Clases de hoy
                    </p>

                    <p className="mt-2 text-4xl font-black text-emerald-600">
                      {totalAsignacionesHoyInstructor}
                    </p>

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Actividades programadas para hoy
                    </p>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -bottom-8 -right-6 text-emerald-500 opacity-10">
                <FaClockIcon className="text-[125px]" />
              </div>
            </div>

            <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-violet-100 bg-violet-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md md:col-span-2 xl:col-span-1">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
                    <FaGraduationCap className="text-4xl" />
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-600">
                      Examenes proximos
                    </p>

                    <p className="mt-2 text-4xl font-black text-violet-600">
                      {examenesProximos.length}
                    </p>

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Programados en los proximos 7 di­as
                    </p>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -bottom-8 -right-6 text-violet-500 opacity-10">
                <FaGraduationCap className="text-[125px]" />
              </div>
            </div>
          </div>

          {examenesProximos.length > 0 && (
            <div className="mb-5 rounded-[24px] border border-amber-200 bg-amber-50 px-5 py-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <FaGraduationCap className="text-amber-700" />

                <h3 className="text-sm font-black text-amber-800">
                  Examenes proximos en los siguientes 7 dÃ­ias
                </h3>
              </div>

              <ul className="space-y-2">
                {examenesProximos.map((ex) => {
                  const fechaEx = new Date(ex.fecha + "T00:00:00");
                  const esHoy = ex.fecha === hoyStr;

                  const etiqueta = esHoy
                    ? "HOY"
                    : fechaEx.toLocaleDateString("es-ES", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      });

                  return (
                    <li
                      key={ex.id}
                      className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-100"
                    >
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          esHoy
                            ? "bg-red-500 text-white"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {etiqueta}
                      </span>

                      <span className="font-black">
                        {ex.estudiante_nombre}
                      </span>

                      <span className="font-semibold text-amber-700">
                        {ex.hora_inicio?.slice(0, 5)} â€” {ex.hora_fin?.slice(0, 5)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-6">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">
                    {MONTHS[vm]} {vy}
                  </h2>

                  <p className="mt-1 text-sm font-medium text-slate-500">
                    Vista mensual de tus clases asignadas
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVy(hoy.getFullYear());
                      setVm(hoy.getMonth());
                      setDiaSeleccionado(hoyStr);
                    }}
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:bg-slate-50"
                  >
                    Hoy
                  </button>

                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 md:p-6">
                <div className="grid grid-cols-7 gap-2 md:gap-3">
                  {DAYS.map((d) => (
                    <div
                      key={d}
                      className="py-2 text-center text-xs font-black uppercase tracking-wide text-slate-500"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 place-items-center gap-2 sm:place-items-stretch md:gap-3">
                  {cells.map((c, idx) => {
                    if (!c) {
                      return (
                        <div
                          key={idx}
                          className="h-10 w-10 sm:h-auto sm:min-h-[95px] sm:w-full lg:min-h-[112px]"
                        />
                      );
                    }

                    const dia = citasPorFecha[c.dateStr] || [];
                    const visibles = dia.slice(0, 2);
                    const extra = dia.length - visibles.length;
                    const esHoy = c.dateStr === hoyStr;

                    return (
                      <div
                        key={idx}
                        onClick={() => setDiaSeleccionado(c.dateStr)}
                        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all duration-200 sm:block sm:h-auto sm:min-h-[95px] sm:w-full sm:rounded-2xl sm:border sm:p-2 lg:min-h-[112px] ${
                          diaSeleccionado === c.dateStr
                            ? "sm:scale-[1.02] sm:border-blue-400 sm:bg-blue-50 sm:shadow-sm"
                            : "sm:border-slate-200 sm:bg-white sm:hover:border-blue-200 sm:hover:bg-blue-50/30"
                        }`}
                      >
                        {dia.length > 0 && (
                          <span className="absolute -right-1 -top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow-md sm:-right-2 sm:-top-2 sm:h-6 sm:min-w-6 sm:px-1.5 sm:text-[11px]">
                            {dia.length}
                          </span>
                        )}
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-black sm:mb-2 ${
                            diaSeleccionado === c.dateStr
                              ? "border-blue-600 bg-blue-600 text-white"
                              : esHoy
                              ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          {c.day}
                        </div>

                        <div className="hidden space-y-1 sm:block">
                          {visibles.map((a) => (
                            <div
                              key={a.id}
                              className={`truncate rounded-lg px-2 py-1 text-[11px] font-bold leading-tight ${
                                a.es_examen
                                  ? "bg-amber-600 text-white"
                                  : INSTRUCTOR_COLORS[a.instructor] ||
                                    "bg-slate-700 text-white"
                              }`}
                              title={`${a.hora_inicio?.slice(0, 5)} ${a.estudiante_nombre}`}
                            >
                              {a.hora_inicio?.slice(0, 5)} {a.estudiante_nombre}
                            </div>
                          ))}

                          {extra > 0 && (
                            <div className="text-[11px] font-black text-slate-400">
                              +{extra} mas
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="h-fit overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                    <FaClipboardList className="text-xl" />
                  </div>

                  <div>
                    <h2 className="text-xl font-black text-slate-900">
                      {diaSeleccionado
                        ? `Clases del ${new Date(diaSeleccionado + "T00:00:00").toLocaleDateString("es-ES", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })}`
                        : "Clases programadas este mes"}
                    </h2>

                    <p className="mt-1 text-sm font-medium text-slate-500">
                      {asignacionesPanelInstructor.length} actividad(es)
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 p-5">
                {asignacionesPanelInstructor.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-400">
                    No hay clases para mostrar.
                  </div>
                )}

                {asignacionesPanelInstructor.map((a) => {
                  const examenProcesable = examenPolicialPendiente(a);

                  return (
                    <button
                      key={a.id}
                      type="button"
                      disabled={!examenProcesable}
                      onClick={() => {
                        if (!examenPolicialPendiente(a)) {
                          setModalResultadoExamen(false);
                          setCitaSeleccionada(null);
                          return;
                        }

                        setCitaSeleccionada(a);
                        setModalResultadoExamen(true);
                      }}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        examenProcesable
                          ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-md"
                          : "cursor-default"
                      } ${
                        a.es_examen
                          ? "border-amber-200 bg-amber-50"
                          : "border-blue-100 bg-blue-50/60"
                      }`}
                    >
                      <div
                        className={`mb-3 flex items-center gap-2 text-sm font-black ${
                          a.es_examen ? "text-amber-700" : "text-blue-700"
                        }`}
                      >
                        {a.es_examen ? (
                          <FaGraduationCap className="text-sm" />
                        ) : (
                          <FaClockIcon className="text-sm" />
                        )}

                        {a.hora_inicio?.slice(0, 5)} - {a.hora_fin?.slice(0, 5)}
                      </div>

                      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                        <FaUserAlt className="text-slate-400" />
                        {a.estudiante_nombre}
                      </div>

                      <div className="text-xs font-black text-slate-500">
                        {a.es_examen
                          ? "EXAMEN POLICIAL"
                          : `Clase ${a.numero_clase}`}
                      </div>

                      {a.horario && (
                        <div className="mt-2 text-xs font-semibold text-slate-400">
                          Horario: {a.horario}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <ModalExamenManual
            abierto={modalExamen}
            onClose={() => setModalExamen(false)}
            onCreada={cargar}
          />

          <ModalResultadoExamen
            abierto={modalResultadoExamen}
            cita={citaSeleccionada}
            onClose={() => {
              setModalResultadoExamen(false);
              setCitaSeleccionada(null);
            }}
            onActualizado={(citaActualizada) => {
              if (citaActualizada?.id) {
                setCitas((prev) =>
                  prev.map((item) =>
                    item.id === citaActualizada.id
                      ? {
                          ...item,
                          ...citaActualizada,
                        }
                      : item
                  )
                );

                setHoyCitas((prev) =>
                  prev.map((item) =>
                    item.id === citaActualizada.id
                      ? {
                          ...item,
                          ...citaActualizada,
                        }
                      : item
                  )
                );
              }

              cargar();
            }}
          />
        </div>
      </div>
    );
  }

  /* ============== VISTA ESTUDIANTE ============== */
  if (esEstudiante) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] px-4 py-5 md:px-8 lg:px-10">
        <div className="mx-auto max-w-[1500px]">
          <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-100">
                <FaCalendarAlt className="text-3xl" />
              </div>

              <div>
                <h1 className="text-4xl font-black tracking-tight text-slate-900">
                  Mi Calendario
                </h1>

                <p className="mt-2 text-base text-slate-500">
                  Consulta tus clases, horarios asignados y actividades programadas.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-blue-100 bg-blue-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
                    <FaCalendarCheck className="text-4xl" />
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-600">
                      Clases del mes
                    </p>

                    <p className="mt-2 text-4xl font-black text-blue-600">
                      {citas.length}
                    </p>

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Actividades programadas en el mes actual
                    </p>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -bottom-8 -right-6 text-blue-500 opacity-10">
                <FaCalendarCheck className="text-[125px]" />
              </div>
            </div>

            <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-emerald-100 bg-emerald-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                    <FaClockIcon className="text-4xl" />
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-600">
                      Clases de hoy
                    </p>

                    <p className="mt-2 text-4xl font-black text-emerald-600">
                      {totalAsignacionesHoyEstudiante}
                    </p>

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Actividades programadas para hoy
                    </p>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -bottom-8 -right-6 text-emerald-500 opacity-10">
                <FaClockIcon className="text-[125px]" />
              </div>
            </div>

            <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-violet-100 bg-violet-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md md:col-span-2 xl:col-span-1">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
                    <FaGraduationCap className="text-4xl" />
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-600">
                      Examenes programados
                    </p>

                    <p className="mt-2 text-4xl font-black text-violet-600">
                      {totalExamenesEstudiante}
                    </p>

                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Examenes pendientes o proximos
                    </p>
                  </div>
                </div>
              </div>

              <div className="pointer-events-none absolute -bottom-8 -right-6 text-violet-500 opacity-10">
                <FaGraduationCap className="text-[125px]" />
              </div>
            </div>
          </div>

          {examenesProximos.length > 0 && (
            <div className="mb-5 rounded-[24px] border border-amber-200 bg-amber-50 px-5 py-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <FaGraduationCap className="text-amber-700" />

                <h3 className="text-sm font-black text-amber-800">
                  Examenes proximos en los siguientes 7 dí­as
                </h3>
              </div>

              <ul className="space-y-2">
                {examenesProximos.map((ex) => {
                  const fechaEx = new Date(ex.fecha + "T00:00:00");
                  const esHoy = ex.fecha === hoyStr;

                  const etiqueta = esHoy
                    ? "HOY"
                    : fechaEx.toLocaleDateString("es-ES", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      });

                  return (
                    <li
                      key={ex.id}
                      className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-100"
                    >
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          esHoy
                            ? "bg-red-500 text-white"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {etiqueta}
                      </span>

                      <span className="font-black">
                        {ex.estudiante_nombre || "Examen Policial"}
                      </span>

                      <span className="font-semibold text-amber-700">
                        {ex.hora_inicio?.slice(0, 5)} â€” {ex.hora_fin?.slice(0, 5)}
                      </span>

                      <span className="text-xs font-medium text-amber-600">
                        Instructor: {ex.instructor_nombre || "Sin instructor"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-6">
            <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">
                    {MONTHS[vm]} {vy}
                  </h2>

                  <p className="mt-1 text-sm font-medium text-slate-500">
                    Vista mensual de tus actividades
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVy(hoy.getFullYear());
                      setVm(hoy.getMonth());
                      setDiaSeleccionado(hoyStr);
                    }}
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:bg-slate-50"
                  >
                    Hoy
                  </button>

                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 md:p-6">
                <div className="grid grid-cols-7 gap-2 md:gap-3">
                  {DAYS.map((d) => (
                    <div
                      key={d}
                      className="py-2 text-center text-xs font-black uppercase tracking-wide text-slate-500"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 place-items-center gap-2 sm:place-items-stretch md:gap-3">
                  {cells.map((c, idx) => {
                    if (!c) {
                      return (
                        <div
                          key={idx}
                          className="h-10 w-10 sm:h-auto sm:min-h-[95px] sm:w-full lg:min-h-[112px]"
                        />
                      );
                    }

                    const dia = citas.filter((a) => a.fecha === c.dateStr);
                    const visibles = dia.slice(0, 2);
                    const extra = dia.length - visibles.length;
                    const esHoy = c.dateStr === hoyStr;

                    return (
                      <div
                        key={idx}
                        onClick={() => setDiaSeleccionado(c.dateStr)}
                        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all duration-200 sm:block sm:h-auto sm:min-h-[95px] sm:w-full sm:rounded-2xl sm:border sm:p-2 lg:min-h-[112px] ${
                          diaSeleccionado === c.dateStr
                            ? "sm:scale-[1.02] sm:border-blue-400 sm:bg-blue-50 sm:shadow-sm"
                            : "sm:border-slate-200 sm:bg-white sm:hover:border-blue-200 sm:hover:bg-blue-50/30"
                        }`}
                      >
                        {dia.length > 0 && (
                          <span className="absolute -right-1 -top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow-md sm:-right-2 sm:-top-2 sm:h-6 sm:min-w-6 sm:px-1.5 sm:text-[11px]">
                            {dia.length}
                          </span>
                        )}

                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-black sm:mb-2 ${
                            diaSeleccionado === c.dateStr
                              ? "border-blue-600 bg-blue-600 text-white"
                              : esHoy
                              ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          {c.day}
                        </div>

                        <div className="hidden space-y-1 sm:block">
                          {visibles.map((a) => (
                            <div
                              key={a.id}
                              className={`truncate rounded-lg px-2 py-1 text-[11px] font-bold leading-tight ${
                                a.es_examen
                                  ? "bg-amber-600 text-white"
                                  : INSTRUCTOR_COLORS[a.instructor] ||
                                    "bg-slate-700 text-white"
                              }`}
                              title={`${a.hora_inicio?.slice(0, 5)} ${
                                a.es_examen ? "Examen Policial" : `Clase ${a.numero_clase}`
                              }`}
                            >
                              {a.es_examen
                                ? `Examen a· ${a.hora_inicio?.slice(0, 5)}`
                                : `Clase ${a.numero_clase} Â· ${a.hora_inicio?.slice(0, 5)}`}
                            </div>
                          ))}

                          {extra > 0 && (
                            <div className="text-[11px] font-black text-slate-400">
                              +{extra} mas
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="h-fit overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                    <FaClipboardList className="text-xl" />
                  </div>

                  <div>
                    <h2 className="text-xl font-black text-slate-900">
                      {diaSeleccionado
                        ? `Actividades del ${new Date(diaSeleccionado + "T00:00:00").toLocaleDateString("es-ES", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })}`
                        : "Mis proximas actividades"}
                    </h2>

                    <p className="mt-1 text-sm font-medium text-slate-500">
                      {asignacionesPanelEstudiante.length} actividad(es)
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 p-5">
                {asignacionesPanelEstudiante.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-400">
                    No tienes actividades programadas.
                  </div>
                )}

                {asignacionesPanelEstudiante.map((a) => {
                  return (
                    <div
                      key={a.id}
                      className={`w-full rounded-2xl border p-4 text-left ${
                        a.es_examen
                          ? "border-amber-200 bg-amber-50"
                          : "border-blue-100 bg-blue-50/60"
                      }`}
                    >
                      <div
                        className={`mb-3 flex items-center gap-2 text-sm font-black ${
                          a.es_examen ? "text-amber-700" : "text-blue-700"
                        }`}
                      >
                        {a.es_examen ? (
                          <FaGraduationCap className="text-sm" />
                        ) : (
                          <FaClockIcon className="text-sm" />
                        )}

                        {a.hora_inicio?.slice(0, 5)} - {a.hora_fin?.slice(0, 5)}
                      </div>

                      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                        <FaUserAlt className="text-slate-400" />
                        {a.es_examen
                          ? "EXAMEN POLICIAL"
                          : `Clase ${a.numero_clase}`}
                      </div>

                      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                        <FaChalkboardTeacher className="text-slate-400" />
                        Instructor: {a.instructor_nombre || "Sin instructor"}
                      </div>

                      {a.horario && (
                        <div className="mt-2 text-xs font-semibold text-slate-400">
                          Horario: {a.horario}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  /* ============== VISTA ADMIN ============== */
  return (
    <div className="min-h-screen bg-[#f6f8fc] px-4 py-5 md:px-8 lg:px-10">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-100">
              <FaCalendarAlt className="text-3xl" />
            </div>

            <div>
              <h1 className="text-4xl font-black tracking-tight text-slate-900">
                Calendario
              </h1>

              <p className="mt-2 text-base text-slate-500">
                Asignación de horarios y estudiantes
              </p>
            </div>
          </div>

          <div className="flex w-full items-center justify-end gap-3 lg:w-auto">
            <div className="relative shrink-0">
              {mostrarExamenes && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMostrarExamenes(false)}
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                onClick={() => setMostrarExamenes((prev) => !prev)}
                aria-label={`Exámenes próximos: ${examenesProximos.length}`}
                aria-expanded={mostrarExamenes}
                aria-controls={mostrarExamenes ? "panel-examenes-proximos" : undefined}
                title="Exámenes próximos"
                className={`relative flex h-12 w-12 items-center justify-center rounded-2xl border bg-white shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 ${mostrarExamenes ? "z-50 border-blue-200 text-blue-600" : "border-slate-200 text-slate-600"}`}
              >
                <Bell size={23} strokeWidth={2} />
                {examenesProximos.length > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-black text-white shadow-sm">
                    {examenesProximos.length > 99 ? "99+" : examenesProximos.length}
                  </span>
                )}
              </button>

              {mostrarExamenes && (
                <section
                  id="panel-examenes-proximos"
                  aria-label="Exámenes próximos"
                  className="fixed left-4 right-4 top-24 z-50 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 lg:absolute lg:left-auto lg:right-0 lg:top-full lg:mt-3 lg:w-[390px]"
                >
                  <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                      <FaGraduationCap size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-black text-slate-800">Exámenes próximos</h3>
                      <p className="mt-1 text-xs font-medium text-slate-500">Programados en los siguientes 7 días</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMostrarExamenes(false)}
                      aria-label="Cerrar notificaciones"
                      className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="max-h-[min(380px,55vh)] space-y-3 overflow-y-auto p-4">
                    {examenesProximos.length === 0 ? (
                      <div className="flex flex-col items-center py-10 text-center">
                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                          <Bell size={26} />
                        </div>
                        <p className="text-sm font-bold text-slate-600">No hay exámenes próximos</p>
                        <p className="mt-1 text-xs text-slate-400">Las próximas asignaciones aparecerán aquí.</p>
                      </div>
                    ) : (
                      examenesProximos.map((ex) => {
                        const fechaEx = new Date(ex.fecha + "T00:00:00");
                        const esHoy = ex.fecha === hoyStr;
                        return (
                          <div key={ex.id} className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/40">
                            <div className="mb-3 flex items-center justify-between">
                              <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${esHoy ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-700"}`}>
                                {esHoy ? "HOY" : fechaEx.toLocaleDateString("es-NI", { weekday: "short", day: "numeric", month: "short" })}
                              </span>
                              <span className="h-2 w-2 rounded-full bg-red-500" />
                            </div>
                            <h4 className="text-sm font-black text-slate-800">{ex.estudiante_nombre}</h4>
                            <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-slate-500">
                              <FaClockIcon className="text-blue-500" />
                              {ex.hora_inicio?.slice(0, 5)} - {ex.hora_fin?.slice(0, 5)}
                            </div>
                            <div className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-500">
                              <FaChalkboardTeacher className="text-blue-500" />
                              Instructor: {ex.instructor_nombre || "Sin instructor"}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-center">
                    <p className="text-xs font-semibold text-slate-500">{examenesProximos.length} examen(es) próximo(s)</p>
                  </div>
                </section>
              )}
            </div>

            {esAdmin && (
              <button
                type="button"
                onClick={() => setModalNueva(true)}
                className="group inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-8 text-sm font-black text-white shadow-lg shadow-emerald-600/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-emerald-600/35 md:flex-none"
              >
                <FaPlus className="text-sm transition-transform duration-300 group-hover:rotate-90" />
                Nueva Asignación
              </button>
            )}
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-blue-100 bg-blue-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
                  <FaCalendarCheck className="text-4xl" />
                </div>

                <div>
                  <p className="text-base font-bold text-slate-600">
                    Asignaciones totales
                  </p>

                  <p className="mt-2 text-4xl font-black text-blue-600">
                    {totalAsignacionesMes}
                  </p>

                  <p className="mt-2 text-sm font-medium text-slate-500">
                    Total de asignaciones en el mes
                  </p>
                </div>
              </div>
            </div>

            <div className="pointer-events-none absolute -bottom-8 -right-6 text-blue-500 opacity-10">
              <FaCalendarCheck className="text-[125px]" />
            </div>
          </div>

          <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-emerald-100 bg-emerald-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                  <FaClockIcon className="text-4xl" />
                </div>

                <div>
                  <p className="text-base font-bold text-slate-600">
                    Asignaciones de hoy
                  </p>

                  <p className="mt-2 text-4xl font-black text-emerald-600">
                    {totalAsignacionesHoy}
                  </p>

                  <p className="mt-2 text-sm font-medium text-slate-500">
                    Clases programadas para hoy
                  </p>
                </div>
              </div>
            </div>

            <div className="pointer-events-none absolute -bottom-8 -right-6 text-emerald-500 opacity-10">
              <FaClockIcon className="text-[125px]" />
            </div>
          </div>

          <div className="relative min-h-[150px] overflow-hidden rounded-[28px] border border-violet-100 bg-violet-50/60 px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md md:col-span-2 xl:col-span-1">
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
                  <FaChalkboardTeacher className="text-4xl" />
                </div>

                <div>
                  <p className="text-base font-bold text-slate-600">
                    Instructores asignados
                  </p>

                  <p className="mt-2 text-4xl font-black text-violet-600">
                    {instructoresConAsignaciones}
                  </p>

                  <p className="mt-2 text-sm font-medium text-slate-500">
                    Instructores con clases este mes
                  </p>
                </div>
              </div>
            </div>

            <div className="pointer-events-none absolute -bottom-8 -right-6 text-violet-500 opacity-10">
              <FaChalkboardTeacher className="text-[125px]" />
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-500">
              <FaFilter className="text-blue-500" />
              Filtrar por instructor
            </label>

            <select
              value={filtroInstructor}
              onChange={(e) =>
                setFiltroInstructor(e.target.value)
              }
              className="h-12 min-w-[280px] rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            >
              <option value="all">
                Todos los instructores
              </option>

              {instructores.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nombre_completo ||
                    `${i.nombre || ""} ${
                      i.apellido || ""
                    }`.trim() ||
                    `Instructor ${i.id}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-500">
              <FaUserAlt className="text-blue-500" />
              Buscar estudiante
            </label>

            <div className="relative w-full max-w-[380px]">
              <input
                type="search"
                value={busquedaEstudiante}
                onChange={(e) =>
                  setBusquedaEstudiante(e.target.value)
                }
                placeholder="Nombre o cédula"
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 pr-11 text-sm font-semibold text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              />

              {busquedaEstudiante && (
                <button
                  type="button"
                  onClick={() =>
                    setBusquedaEstudiante("")
                  }
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-lg font-bold text-slate-500 hover:bg-slate-200"
                  aria-label="Limpiar búsqueda"
                >
                  &times;
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-6">
          <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7">
              <div>
                <h2 className="text-2xl font-black text-slate-900">
                  {MONTHS[vm]} {vy}
                </h2>

                <p className="mt-1 text-sm font-medium text-slate-500">
                  Vista mensual de clases y asignaciones
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVy(hoy.getFullYear());
                    setVm(hoy.getMonth());
                    setDiaSeleccionado(hoyStr);
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:bg-slate-50"
                >
                  Hoy
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-4 md:p-6">
              <div className="grid grid-cols-7 gap-2 md:gap-3">
                {DAYS.map((d) => (
                  <div
                    key={d}
                    className="py-2 text-center text-xs font-black uppercase tracking-wide text-slate-500"
                  >
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 place-items-center gap-2 sm:place-items-stretch md:gap-3">
                {cells.map((c, idx) => {
                  if (!c) {
                    return (
                      <div
                        key={idx}
                        className="h-10 w-10 sm:h-auto sm:min-h-[95px] sm:w-full lg:min-h-[112px]"
                      />
                    );
                  }
                  const dia = citasPorFecha[c.dateStr] || [];
                  const visibles = dia.slice(0, 2);
                  const extra = dia.length - visibles.length;
                  const esHoy = c.dateStr === hoyStr;

                  return (
                    <div
                      key={idx}
                      onClick={() => setDiaSeleccionado(c.dateStr)}
                      className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all duration-200 sm:block sm:h-auto sm:min-h-[95px] sm:w-full sm:rounded-2xl sm:border sm:p-2 lg:min-h-[112px] ${
                        diaSeleccionado === c.dateStr
                          ? "sm:scale-[1.02] sm:border-blue-400 sm:bg-blue-50 sm:shadow-sm"
                          : "sm:border-slate-200 sm:bg-white sm:hover:border-blue-200 sm:hover:bg-blue-50/30"
                      }`}
                    >
                      {dia.length > 0 && (
                        <span className="absolute -right-1 -top-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow-md sm:-right-2 sm:-top-2 sm:h-6 sm:min-w-6 sm:px-1.5 sm:text-[11px]">
                          {dia.length}
                        </span>
                      )}

                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-black sm:mb-2 ${
                          diaSeleccionado === c.dateStr
                            ? "border-blue-600 bg-blue-600 text-white"
                            : esHoy
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-white text-slate-800"
                        }`}
                      >
                        {c.day}
                      </div>

                      <div className="hidden space-y-1 sm:block">
                        {visibles.map((a) => (
                          <div
                            key={a.id}
                            className={`truncate rounded-lg px-2 py-1 text-[11px] font-bold leading-tight ${
                              a.es_examen
                                ? "bg-amber-600 text-white"
                                : INSTRUCTOR_COLORS[a.instructor] ||
                                  "bg-slate-700 text-white"
                            }`}
                            title={`${a.hora_inicio?.slice(0, 5)} ${a.estudiante_nombre}`}
                          >
                            {a.hora_inicio?.slice(0, 5)} {a.estudiante_nombre}
                          </div>
                        ))}

                        {extra > 0 && (
                          <div className="text-[11px] font-black text-slate-400">
                            +{extra} mas
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {instructores.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="mb-3 text-sm font-black text-slate-700">
                    Leyenda de instructores
                  </h3>

                  <div className="flex flex-wrap gap-3">
                    {instructores.map((inst) => (
                      <div
                        key={inst.id}
                        className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 ring-1 ring-slate-100"
                      >
                        <span
                          className={`h-3.5 w-3.5 rounded-full ${
                            INSTRUCTOR_COLORS[inst.id] || "bg-slate-700"
                          }`}
                        />

                        {inst.nombre_completo ||
                          `${inst.nombre || ""} ${inst.apellido || ""}`.trim() ||
                          `Instructor ${inst.id}`}
                      </div>
                    ))}

                    <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 ring-1 ring-amber-100">
                      <span className="h-3.5 w-3.5 rounded-full bg-amber-600" />
                      Examen Policial
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="h-fit overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                  <FaClipboardList className="text-xl" />
                </div>

                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    {diaSeleccionado
                      ? `Clases del ${nombreFechaSeleccionada}`
                      : "Asignaciones de Hoy"}
                  </h2>

                  <p className="mt-1 text-sm font-medium text-slate-500">
                    {asignacionesPanelAdmin.length} asignacion(es)
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-5">
              {asignacionesPanelAdmin.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-400">
                  No hay clases para mostrar.
                </div>
              )}

              {asignacionesPanelAdmin.map((a) => {
                return (
                  <div
                    key={a.id}
                    role="button"
                    tabIndex={a.es_examen ? -1 : 0}
                    onClick={() => {
                      if (a.es_examen) return;

                      setCitaSeleccionada(a);
                      setModalEditar(true);
                    }}
                    onKeyDown={(event) => {
                      if (
                        !a.es_examen &&
                        (event.key === "Enter" || event.key === " ")
                      ) {
                        setCitaSeleccionada(a);
                        setModalEditar(true);
                      }
                    }}
                    className={`relative w-full rounded-2xl border p-4 text-left transition ${
                      a.es_examen
                        ? "cursor-default"
                        : "cursor-pointer hover:-translate-y-0.5 hover:shadow-md"
                    } ${
                      a.es_examen
                        ? "border-amber-200 bg-amber-50"
                        : "border-blue-100 bg-blue-50/60"
                    }`}
                  >
                    <div
                      className={`mb-3 flex items-center gap-2 text-sm font-black ${
                        a.es_examen ? "text-amber-700" : "text-blue-700"
                      }`}
                    >
                      {a.es_examen ? (
                        <FaGraduationCap className="text-sm" />
                      ) : (
                        <FaClockIcon className="text-sm" />
                      )}

                      {a.hora_inicio?.slice(0, 5)} - {a.hora_fin?.slice(0, 5)}
                    </div>

                    <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                      <FaUserAlt className="text-slate-400" />
                      {a.estudiante_nombre}
                    </div>

                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                      <FaChalkboardTeacher className="text-slate-400" />
                      Instructor: {a.instructor_nombre || "Sin instructor"}
                    </div>

                    <div className="text-xs font-black text-slate-500">
                      {a.es_examen
                        ? "Examen Policial"
                      : `Clase ${a.numero_clase}`}
                    </div>

                    {esSuperadmin && (
                      <div
                        className="absolute right-3 top-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCitaSuperadmin(a);
                            setModalSuperadmin(true);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 shadow-sm ring-1 ring-indigo-100 transition hover:bg-indigo-100 hover:text-indigo-800"
                          title="Herramientas de superadministrador"
                          aria-label="Herramientas de superadministrador"
                        >
                          <MoreVertical size={17} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <CalendarioForm
        abierto={modalNueva}
        onClose={() => setModalNueva(false)}
        onCreada={cargar}
      />

      {modalSuperadmin && citaSuperadmin && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-400/25 p-4 backdrop-blur-sm"
          onClick={() => setModalSuperadmin(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-[0_32px_90px_rgba(15,23,42,0.22)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative overflow-hidden border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-teal-50 to-white px-7 py-6 text-slate-800">
              <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-emerald-200/40 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 left-24 h-48 w-48 rounded-full bg-teal-100/60 blur-3xl" />
              <div className="flex items-start gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-white text-emerald-600 shadow-sm">
                  <ShieldAlert size={23} />
                </div>
                <div className="relative">
                  <p className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
                    Herramientas de superadministrador
                  </p>
                  <h3 className="text-xl font-black tracking-tight">
                    Control avanzado de calendario
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    DiagnÃ³stico, reparaciÃ³n y control de asignaciones.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalSuperadmin(false)}
                className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white/90 text-slate-500 shadow-sm transition hover:bg-emerald-50 hover:text-emerald-700"
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-7">
              <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:grid-cols-3">
                <div className="border-b border-slate-200 px-4 py-4 sm:border-b-0 sm:border-r">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Estudiante</p>
                  <p className="mt-1 truncate text-sm font-black text-slate-800">
                    {citaSuperadmin.estudiante_nombre}
                  </p>
                </div>
                <div className="border-b border-slate-200 px-4 py-4 sm:border-b-0 sm:border-r">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Horario</p>
                  <p className="mt-1 text-sm font-black text-slate-800">
                    {citaSuperadmin.hora_inicio?.slice(0, 5)} - {citaSuperadmin.hora_fin?.slice(0, 5)}
                  </p>
                </div>
                <div className="px-4 py-4">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Clase</p>
                  <p className="mt-1 text-sm font-black text-slate-800">
                    {citaSuperadmin.es_examen ? "Examen policial" : `Clase ${citaSuperadmin.numero_clase}`}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                    Diagnostico y repair
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button type="button" onClick={() => ejecutarAccionSuperadmin("cancelar_bloque", citaSuperadmin)} className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-50/40 hover:shadow-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition group-hover:bg-amber-100"><Ban size={19} /></span>
                    <span><span className="block text-sm font-black text-slate-800">Cancelar bloque</span><span className="mt-1 block text-xs font-medium leading-relaxed text-slate-500">Cancela las clases pendientes conservando el historial.</span></span>
                  </button>
                  <button type="button" onClick={() => ejecutarAccionSuperadmin("forzar_disponibilidad", citaSuperadmin)} className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-50/40 hover:shadow-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-100"><UnlockKeyhole size={19} /></span>
                    <span><span className="block text-sm font-black text-slate-800">Forzar disponibilidad</span><span className="mt-1 block text-xs font-medium leading-relaxed text-slate-500">Libera el horario del instructor con una justificaciÃ³n.</span></span>
                  </button>
                  <button type="button" onClick={() => ejecutarAccionSuperadmin("conflictos", citaSuperadmin)} className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50/40 hover:shadow-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100"><ScanSearch size={19} /></span>
                    <span><span className="block text-sm font-black text-slate-800">Detectar conflictos</span><span className="mt-1 block text-xs font-medium leading-relaxed text-slate-500">Valida cruces de horario, instructor o estudiante.</span></span>
                  </button>
                  <button type="button" onClick={() => ejecutarAccionSuperadmin("reparar_estado", citaSuperadmin)} className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50/40 hover:shadow-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-100"><Wrench size={19} /></span>
                    <span><span className="block text-sm font-black text-slate-800">Reparar estado</span><span className="mt-1 block text-xs font-medium leading-relaxed text-slate-500">Corrige estados inconsistentes y registra el motivo.</span></span>
                  </button>
                </div>

                <button type="button" onClick={() => ejecutarAccionSuperadmin("historial", citaSuperadmin)} className="group mt-3 flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow-md">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-slate-200"><History size={19} /></span>
                  <span><span className="block text-sm font-black text-slate-800">Ver historial de cambios</span><span className="mt-1 block text-xs font-medium text-slate-500">Consulta las acciones avanzadas registradas para esta cita.</span></span>
                </button>
              </div>

              <div className="rounded-2xl border border-red-100 bg-red-50/60 p-5">
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-100 text-red-600"><Layers3 size={15} /></span>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-red-500">
                    Zona crÃ­tica Â· eliminaciÃ³n irreversible
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button type="button" onClick={() => ejecutarAccionSuperadmin("eliminar_cita", citaSuperadmin)} className="group flex items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:bg-red-50">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 group-hover:bg-red-100"><Trash2 size={19} /></span>
                    <span><span className="block text-sm font-black text-red-700">Eliminar esta cita</span><span className="mt-1 block text-xs font-medium leading-relaxed text-red-500">Borra solo esta clase y sus datos dependientes.</span></span>
                  </button>
                  <button type="button" onClick={() => ejecutarAccionSuperadmin("eliminar_bloque", citaSuperadmin)} className="group flex items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-50 hover:shadow-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 group-hover:bg-red-200"><Layers3 size={19} /></span>
                    <span><span className="block text-sm font-black text-red-700">Eliminar bloque completo</span><span className="mt-1 block text-xs font-medium leading-relaxed text-red-500">Borra todas las clases regulares de la matrÃ­cula.</span></span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <CalendarioEditarForm
        abierto={modalEditar}
        onClose={() => setModalEditar(false)}
        onActualizada={cargar}
        cita={citaSeleccionada}
      />
    </div>
  );
}