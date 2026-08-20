// src/pages/dashboard/configuraciones.jsx

import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import axios from "../../api/axios";

import {
  IoSettingsOutline,
  IoAddOutline,
  IoSaveOutline,
  IoCloseOutline,
  IoCreateOutline,
  IoTrashOutline,
  IoRefreshOutline,
  IoShieldCheckmarkOutline,
  IoCarSportOutline,
  IoCashOutline,
  IoSchoolOutline,
  IoBriefcaseOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoInformationCircleOutline,
} from "react-icons/io5";

function Configuraciones() {
  const endpoints = {
    roles: "/roles/",
    categorias: "/categorias/",
    pagosInstructor: "/pagos-instructor/",
    valoresCurso: "/valores-curso/",
    cargosInstitucionales: "/cargos-institucionales/",
  };

  const secciones = [
    {
      key: "roles",
      titulo: "Roles",
      subtitulo: "Control de permisos",
      descripcion:
        "Administra los roles que se usan para clasificar los accesos dentro del sistema, como administrador, instructor o estudiante.",
      endpoint: endpoints.roles,
      icono: IoShieldCheckmarkOutline,
      color: "blue",
      campos: [
        {
          name: "nombre",
          label: "Nombre del rol",
          type: "text",
          placeholder: "Ejemplo: Administrador",
          required: true,
        },
      ],
      columnas: [{ key: "nombre", label: "Rol" }],
      formInicial: { nombre: "" },
    },
    {
      key: "categorias",
      titulo: "Categorías de vehículo",
      subtitulo: "Categorías para matrícula",
      descripcion:
        "Administra las categorías de vehículo que se asignan durante el proceso de matrícula.",
      endpoint: endpoints.categorias,
      icono: IoCarSportOutline,
      color: "emerald",
      campos: [
        {
          name: "nombre",
          label: "Nombre de la categoría",
          type: "text",
          placeholder: "Ejemplo: Profesional 1,2,3,5,6,7 y 8",
          required: true,
        },
      ],
      columnas: [{ key: "nombre", label: "Categoría" }],
      formInicial: { nombre: "" },
    },
    {
      key: "pagosInstructor",
      titulo: "Pago de instructores",
      subtitulo: "Tarifa por hora",
      descripcion:
        "Configura el monto que se paga al instructor por cada hora impartida. El reporte multiplicará esta tarifa por las horas correspondientes a cada alumno.",
      endpoint: endpoints.pagosInstructor,
      icono: IoCashOutline,
      color: "amber",
      campos: [
        {
          name: "monto_por_alumno",
          label: "Tarifa por hora",
          type: "number",
          placeholder: "Ejemplo: 60",
          required: true,
        },
        {
          name: "fecha_inicio",
          label: "Fecha de inicio",
          type: "date",
          required: true,
        },
        {
          name: "fecha_fin",
          label: "Fecha de finalización",
          type: "date",
          required: false,
        },
        {
          name: "descripcion",
          label: "Descripción",
          type: "text",
          placeholder: "Ejemplo: Pago vigente para cursos regulares",
          required: false,
        },
        {
          name: "activo",
          label: "Pago activo",
          type: "checkbox",
          required: false,
        },
      ],
      columnas: [
        {
          key: "monto_por_alumno",
          label: "Tarifa por hora",
          money: true,
        },
        {
          key: "fecha_inicio",
          label: "Inicio",
          date: true,
        },
        {
          key: "fecha_fin",
          label: "Fin",
          date: true,
        },
        {
          key: "descripcion",
          label: "Descripción",
        },
        {
          key: "activo",
          label: "Estado",
          boolean: true,
        },
      ],
      formInicial: {
        monto_por_alumno: "",
        fecha_inicio: "",
        fecha_fin: "",
        descripcion: "",
        activo: true,
      },
    },
    {
      key: "valoresCurso",
      titulo: "Valores de curso",
      subtitulo: "Precios y horas",
      descripcion:
        "Configura el precio por hora, cantidad de horas y precio total de los cursos Principiante, Intermedio y Avanzado.",
      endpoint: endpoints.valoresCurso,
      icono: IoSchoolOutline,
      color: "purple",
      campos: [
        {
          name: "tipo_curso",
          label: "Tipo de curso",
          type: "select",
          required: true,
          options: [
            { value: "Principiante", label: "Principiante" },
            { value: "Intermedio", label: "Intermedio" },
            { value: "Avanzado", label: "Avanzado" },
          ],
        },
        {
          name: "precio_hora",
          label: "Precio por hora",
          type: "number",
          placeholder: "Ejemplo: 433.33",
          required: true,
        },
        {
          name: "cantidad_horas",
          label: "Cantidad de horas",
          type: "number",
          placeholder: "Ejemplo: 15",
          required: true,
        },
        {
          name: "precio_total",
          label: "Precio total",
          type: "number",
          placeholder: "Ejemplo: 6500",
          required: true,
        },
        {
          name: "activo",
          label: "Curso activo",
          type: "checkbox",
          required: false,
        },
      ],
      columnas: [
        { key: "tipo_curso", label: "Curso" },
        {
          key: "precio_hora",
          label: "Precio/hora",
          money: true,
        },
        { key: "cantidad_horas", label: "Horas" },
        {
          key: "precio_total",
          label: "Total",
          money: true,
        },
        {
          key: "activo",
          label: "Estado",
          boolean: true,
        },
      ],
      formInicial: {
        tipo_curso: "Principiante",
        precio_hora: "",
        cantidad_horas: 15,
        precio_total: "",
        activo: true,
      },
    },
    {
      key: "cargosInstitucionales",
      titulo: "Cargos institucionales",
      subtitulo: "Autoridades y cargos",
      descripcion:
        "Administra los cargos internos del instituto, como gerente, director, secretaria u otros cargos institucionales.",
      endpoint: endpoints.cargosInstitucionales,
      icono: IoBriefcaseOutline,
      color: "rose",
      campos: [
        {
          name: "nombre",
          label: "Nombre completo",
          type: "text",
          placeholder: "Ejemplo: Juan Pérez",
          required: true,
        },
        {
          name: "cargo",
          label: "Cargo",
          type: "text",
          placeholder: "Ejemplo: Director académico",
          required: true,
        },
        {
          name: "tipo",
          label: "Tipo de cargo",
          type: "select",
          required: true,
          options: [
            { value: "gerente", label: "Gerente" },
            { value: "director", label: "Director" },
            { value: "secretaria", label: "Secretaria" },
            { value: "otro", label: "Otro" },
          ],
        },
        {
          name: "activo",
          label: "Cargo activo",
          type: "checkbox",
          required: false,
        },
      ],
      columnas: [
        { key: "nombre", label: "Nombre" },
        { key: "cargo", label: "Cargo" },
        { key: "tipo", label: "Tipo" },
        {
          key: "activo",
          label: "Estado",
          boolean: true,
        },
      ],
      formInicial: {
        nombre: "",
        cargo: "",
        tipo: "otro",
        activo: true,
      },
    },
  ];

  const [seccionActiva, setSeccionActiva] = useState("roles");
  const [datos, setDatos] = useState({});
  const [formulario, setFormulario] = useState({});
  const [registroEditando, setRegistroEditando] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const configActual = useMemo(
    () => secciones.find((item) => item.key === seccionActiva),
    [seccionActiva]
  );

  const registrosActuales = datos[seccionActiva] || [];

  useEffect(() => {
    if (!configActual) return;

    setFormulario(configActual.formInicial);
    setRegistroEditando(null);
    setMostrarFormulario(false);
    cargarDatos(configActual);
  }, [configActual]);

  const obtenerClaseColor = (color) => {
    const colores = {
      blue: {
        fondo: "bg-blue-50",
        texto: "text-blue-600",
        activo: "bg-blue-600 text-white border-blue-600",
        hover: "hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200",
      },
      emerald: {
        fondo: "bg-emerald-50",
        texto: "text-emerald-600",
        activo: "bg-emerald-600 text-white border-emerald-600",
        hover: "hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200",
      },
      amber: {
        fondo: "bg-amber-50",
        texto: "text-amber-600",
        activo: "bg-amber-500 text-white border-amber-500",
        hover: "hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200",
      },
      purple: {
        fondo: "bg-purple-50",
        texto: "text-purple-600",
        activo: "bg-purple-600 text-white border-purple-600",
        hover: "hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200",
      },
      rose: {
        fondo: "bg-rose-50",
        texto: "text-rose-600",
        activo: "bg-rose-600 text-white border-rose-600",
        hover: "hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200",
      },
    };

    return colores[color] || colores.blue;
  };

  const obtenerMensajeError = (error) => {
    const data = error.response?.data;

    if (!data) return "No se pudo conectar con el servidor.";
    if (typeof data === "string") return data;
    if (data.detail) return data.detail;
    if (data.error) return data.error;

    const primerCampo = Object.keys(data)[0];

    if (primerCampo) {
      const valor = data[primerCampo];

      if (Array.isArray(valor)) {
        return `${primerCampo}: ${valor[0]}`;
      }

      return `${primerCampo}: ${valor}`;
    }

    return "No se pudo procesar la solicitud.";
  };

  const cargarDatos = async (config = configActual) => {
    if (!config) return;

    setCargando(true);

    try {
      const response = await axios.get(config.endpoint);

      const resultado = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setDatos((prev) => ({
        ...prev,
        [config.key]: resultado,
      }));
    } catch (error) {
      console.error("Error cargando datos de configuración:", error);

      Swal.fire({
        icon: "error",
        title: "No se pudo cargar",
        text: `No se pudieron cargar los datos de ${config.titulo}.`,
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setCargando(false);
    }
  };

  const limpiarFormulario = () => {
    if (!configActual) return;

    setFormulario(configActual.formInicial);
    setRegistroEditando(null);
  };

  const abrirNuevoRegistro = () => {
    limpiarFormulario();
    setMostrarFormulario(true);
  };

  const cambiarCampo = (campo, valor) => {
    setFormulario((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  };

  const validarFormulario = () => {
    const camposRequeridos = configActual.campos.filter(
      (campo) => campo.required
    );

    for (const campo of camposRequeridos) {
      const valor = formulario[campo.name];

      if (valor === "" || valor === null || valor === undefined) {
        Swal.fire({
          icon: "warning",
          title: "Campo requerido",
          text: `Debes completar el campo: ${campo.label}.`,
          confirmButtonColor: "#2563eb",
        });

        return false;
      }
    }

    return true;
  };

  const prepararPayload = () => {
    const payload = { ...formulario };

    Object.keys(payload).forEach((key) => {
      if (payload[key] === "") {
        payload[key] = null;
      }
    });

    return payload;
  };

  const guardarRegistro = async (e) => {
    e.preventDefault();

    if (!validarFormulario()) return;

    setGuardando(true);

    try {
      const payload = prepararPayload();

      if (registroEditando) {
        await axios.patch(
          `${configActual.endpoint}${registroEditando.id}/`,
          payload
        );

        Swal.fire({
          icon: "success",
          title: "Registro actualizado",
          text: "Los cambios se guardaron correctamente.",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        await axios.post(configActual.endpoint, payload);

        Swal.fire({
          icon: "success",
          title: "Registro creado",
          text: "El registro se guardó correctamente.",
          timer: 1500,
          showConfirmButton: false,
        });
      }

      limpiarFormulario();
      setMostrarFormulario(false);
      cargarDatos();
    } catch (error) {
      console.error("Error guardando registro:", error);

      Swal.fire({
        icon: "error",
        title: "Error al guardar",
        text: obtenerMensajeError(error),
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setGuardando(false);
    }
  };

  const editarRegistro = (registro) => {
    const nuevoFormulario = { ...configActual.formInicial };

    configActual.campos.forEach((campo) => {
      nuevoFormulario[campo.name] =
        registro[campo.name] !== null && registro[campo.name] !== undefined
          ? registro[campo.name]
          : configActual.formInicial[campo.name];
    });

    setFormulario(nuevoFormulario);
    setRegistroEditando(registro);
    setMostrarFormulario(true);
  };

  const eliminarRegistro = async (registro) => {
    const confirmacion = await Swal.fire({
      title: "¿Eliminar registro?",
      text: "Esta acción intentará eliminar el registro seleccionado. Si está relacionado con otros datos del sistema, el backend puede impedirlo.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
    });

    if (!confirmacion.isConfirmed) return;

    try {
      await axios.delete(`${configActual.endpoint}${registro.id}/`);

      Swal.fire({
        icon: "success",
        title: "Registro eliminado",
        timer: 1400,
        showConfirmButton: false,
      });

      cargarDatos();
    } catch (error) {
      console.error("Error eliminando registro:", error);

      Swal.fire({
        icon: "error",
        title: "No se pudo eliminar",
        text:
          obtenerMensajeError(error) ||
          "Este registro puede estar relacionado con otros datos del sistema.",
        confirmButtonColor: "#dc2626",
      });
    }
  };

  const alternarActivo = async (registro) => {
    try {
      await axios.patch(`${configActual.endpoint}${registro.id}/`, {
        activo: !registro.activo,
      });

      cargarDatos();
    } catch (error) {
      console.error("Error cambiando estado:", error);

      Swal.fire({
        icon: "error",
        title: "No se pudo cambiar el estado",
        text: obtenerMensajeError(error),
        confirmButtonColor: "#dc2626",
      });
    }
  };

  const formatearFecha = (valor) => {
    if (!valor) return "—";

    const fecha = new Date(`${valor}T00:00:00`);

    return fecha.toLocaleDateString("es-NI", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatearDinero = (valor) =>
    `C$ ${Number(valor || 0).toLocaleString("es-NI", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatearValor = (registro, columna) => {
    const valor = registro[columna.key];

    if (columna.boolean) {
      return valor ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <IoCheckmarkCircleOutline />
          Activo
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
          <IoCloseCircleOutline />
          Inactivo
        </span>
      );
    }

    if (columna.money) return formatearDinero(valor);
    if (columna.date) return formatearFecha(valor);
    if (valor === null || valor === undefined || valor === "") return "—";

    return valor;
  };

  const renderCampo = (campo) => {
    if (campo.type === "select") {
      return (
        <div key={campo.name}>
          <label className="mb-2 block text-sm font-bold text-slate-700">
            {campo.label}
          </label>

          <select
            value={formulario[campo.name] ?? ""}
            onChange={(e) => cambiarCampo(campo.name, e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          >
            {campo.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (campo.type === "checkbox") {
      return (
        <div
          key={campo.name}
          className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
        >
          <div>
            <p className="text-sm font-bold text-slate-700">{campo.label}</p>

            <p className="mt-0.5 text-xs text-slate-400">
              Define si este registro estará disponible para usarse en el sistema.
            </p>
          </div>

          <input
            type="checkbox"
            checked={Boolean(formulario[campo.name])}
            onChange={(e) => cambiarCampo(campo.name, e.target.checked)}
            className="h-5 w-5 cursor-pointer accent-blue-600"
          />
        </div>
      );
    }

    return (
      <div key={campo.name}>
        <label className="mb-2 block text-sm font-bold text-slate-700">
          {campo.label}
        </label>

        <input
          type={campo.type}
          value={formulario[campo.name] ?? ""}
          onChange={(e) => cambiarCampo(campo.name, e.target.value)}
          placeholder={campo.placeholder || ""}
          step={campo.type === "number" ? "0.01" : undefined}
          min={campo.type === "number" ? "0" : undefined}
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
        />
      </div>
    );
  };

  const colorActual = obtenerClaseColor(configActual?.color);
  const IconoActual = configActual?.icono || IoSettingsOutline;

  return (
    <div className="min-h-full rounded-3xl bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-3xl bg-blue-50 text-blue-600">
                <IoSettingsOutline size="1.8rem" />
              </div>

              <div>
                <h1 className="text-2xl font-black text-slate-800 md:text-3xl">
                  Configuración del sistema
                </h1>

                <p className="mt-1 max-w-3xl text-sm text-slate-500">
                  Administra los catálogos principales que usa el sistema en usuarios,
                  matrículas, pagos, cursos e información institucional.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => cargarDatos()}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              <IoRefreshOutline size="1.2rem" />
              Actualizar datos
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[320px_1fr]">
          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-3 px-3 text-xs font-black text-slate-400">
              CATÁLOGOS DEL SISTEMA
            </p>

            <div className="space-y-2">
              {secciones.map((seccion) => {
                const Icono = seccion.icono;
                const color = obtenerClaseColor(seccion.color);
                const activo = seccionActiva === seccion.key;

                return (
                  <button
                    key={seccion.key}
                    type="button"
                    onClick={() => setSeccionActiva(seccion.key)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-3 py-3 text-left transition ${
                      activo
                        ? color.activo
                        : `border-transparent bg-white text-slate-600 ${color.hover}`
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                        activo
                          ? "bg-white/20 text-white"
                          : `${color.fondo} ${color.texto}`
                      }`}
                    >
                      <Icono size="1.25rem" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-black">
                        {seccion.titulo}
                      </p>

                      <p
                        className={`truncate text-xs ${
                          activo ? "text-white/80" : "text-slate-400"
                        }`}
                      >
                        {seccion.subtitulo}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-start gap-3">
                <IoInformationCircleOutline
                  className="mt-0.5 shrink-0 text-blue-600"
                  size="1.3rem"
                />

                <p className="text-xs leading-relaxed text-blue-700">
                  Estos registros son catálogos base. Si un dato ya está siendo
                  usado en matrículas, usuarios, recibos o reportes, puede que no
                  se pueda eliminar directamente.
                </p>
              </div>
            </div>
          </aside>

          <main className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-3xl ${colorActual.fondo} ${colorActual.texto}`}
                  >
                    <IconoActual size="1.7rem" />
                  </div>

                  <div>
                    <h2 className="text-xl font-black text-slate-800 md:text-2xl">
                      {configActual.titulo}
                    </h2>

                    <p className="mt-1 max-w-2xl text-sm text-slate-500">
                      {configActual.descripcion}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-bold text-slate-400">
                    Registros guardados
                  </p>

                  <p className="text-2xl font-black text-slate-800">
                    {registrosActuales.length}
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-6">
              {mostrarFormulario && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-sm"
                  onClick={() => {
                    limpiarFormulario();
                    setMostrarFormulario(false);
                  }}
                >
                  <form
                    onSubmit={guardarRegistro}
                    onClick={(event) => event.stopPropagation()}
                    className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl md:p-7"
                  >
                    <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-100 pb-5">
                      <div>
                        <h3 className="text-lg font-black text-slate-800">
                          {registroEditando ? "Editar registro" : "Nuevo registro"}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          Completa los campos requeridos.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          limpiarFormulario();
                          setMostrarFormulario(false);
                        }}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl bg-slate-100 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                        title="Cerrar formulario"
                      >
                        <IoCloseOutline size="1.4rem" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {configActual.campos.map((campo) => renderCampo(campo))}
                    </div>

                    <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
                      <button
                        type="button"
                        onClick={() => {
                          limpiarFormulario();
                          setMostrarFormulario(false);
                        }}
                        className="cursor-pointer rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        disabled={guardando}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-sm font-black text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {registroEditando ? (
                          <>
                            <IoSaveOutline size="1.2rem" />
                            Guardar cambios
                          </>
                        ) : (
                          <>
                            <IoAddOutline size="1.3rem" />
                            Crear registro
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
              <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-lg font-black text-slate-800">
                      Registros guardados
                    </h3>

                    <p className="text-sm text-slate-500">
                      Lista actual de {configActual.titulo.toLowerCase()}.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {cargando && (
                      <span className="text-sm font-bold text-blue-600">
                        Cargando...
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={abrirNuevoRegistro}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-blue-700"
                    >
                      <IoAddOutline size="1.2rem" />
                      Nuevo registro
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50">
                      <tr>
                        {configActual.columnas.map((columna) => (
                          <th
                            key={columna.key}
                            className="whitespace-nowrap px-5 py-4 text-left text-xs font-black uppercase text-slate-500"
                          >
                            {columna.label}
                          </th>
                        ))}

                        <th className="whitespace-nowrap px-5 py-4 text-right text-xs font-black uppercase text-slate-500">
                          Acciones
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {!cargando && registrosActuales.length === 0 && (
                        <tr>
                          <td
                            colSpan={configActual.columnas.length + 1}
                            className="px-5 py-12 text-center"
                          >
                            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-50 text-slate-400">
                              <IoSettingsOutline size="1.6rem" />
                            </div>

                            <p className="font-black text-slate-700">
                              No hay registros
                            </p>

                            <p className="mt-1 text-sm text-slate-400">
                              Crea el primer registro con el botón superior.
                            </p>
                          </td>
                        </tr>
                      )}

                      {registrosActuales.map((registro) => (
                        <tr
                          key={registro.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          {configActual.columnas.map((columna) => (
                            <td
                              key={columna.key}
                              className="whitespace-nowrap px-5 py-4 font-medium text-slate-700"
                            >
                              {formatearValor(registro, columna)}
                            </td>
                          ))}

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              {Object.prototype.hasOwnProperty.call(
                                registro,
                                "activo"
                              ) && (
                                <button
                                  type="button"
                                  onClick={() => alternarActivo(registro)}
                                  className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-black transition ${
                                    registro.activo
                                      ? "bg-red-50 text-red-600 hover:bg-red-100"
                                      : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                  }`}
                                >
                                  {registro.activo
                                    ? "Desactivar"
                                    : "Activar"}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => editarRegistro(registro)}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                                title="Editar"
                              >
                                <IoCreateOutline size="1.2rem" />
                              </button>

                              <button
                                type="button"
                                onClick={() => eliminarRegistro(registro)}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl bg-red-50 text-red-600 transition hover:bg-red-100"
                                title="Eliminar"
                              >
                                <IoTrashOutline size="1.2rem" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>
          </main>
        </section>
      </div>
    </div>
  );
}

export default Configuraciones;