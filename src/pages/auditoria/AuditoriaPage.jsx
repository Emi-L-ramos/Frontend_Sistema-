import {
  useEffect,
  useState,
} from "react";

import {
  FiActivity,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiFilter,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiTerminal,
  FiUser,
} from "react-icons/fi";

import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

const MODULOS = [
  "",
  "Seguridad",
  "Usuarios",
  "Estudiantes",
  "Instructores",
  "Matrículas",
  "Solvencia / Recibos",
  "Calendario",
  "Asistencia",
  "Notas",
  "Certificados",
  "Plan de estudio",
  "Examen teórico",
  "Configuración",
];

const ACCIONES = [
  "",
  "Creó",
  "Editó",
  "Eliminó",
  "Desactivó",
  "Reactivó",
  "Imprimió",
  "Generó",
  "Marcó",
  "Justificó",
  "Habilitó",
  "Inició sesión",
];

const obtenerClaseAccion = (accion = "") => {
  const texto = accion.toLowerCase();

  if (
    texto.includes("elimin") ||
    texto.includes("desactiv")
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (
    texto.includes("edit") ||
    texto.includes("reactiv") ||
    texto.includes("habilit")
  ) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (
    texto.includes("imprim") ||
    texto.includes("gener")
  ) {
    return "border-violet-200 bg-violet-50 text-violet-700";
  }

  if (
    texto.includes("sesión") ||
    texto.includes("sesion")
  ) {
    return "border-slate-200 bg-slate-100 text-slate-700";
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-700";
};

function AuditoriaPage() {
  const { user } = useAuth();

  const [registros, setRegistros] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [pagina, setPagina] = useState(1);

  const [filtros, setFiltros] = useState({
    buscar: "",
    usuario: "",
    modulo: "",
    accion: "",
    fecha_desde: "",
    fecha_hasta: "",
  });

  const tamanoPagina = 25;

  const totalPaginas = Math.max(
    1,
    Math.ceil(total / tamanoPagina)
  );

  const esSuperadmin = Boolean(
    user?.is_superuser
  );

  const cargarRegistros = async (
    paginaSolicitada = pagina,
    filtrosActuales = filtros
  ) => {
    try {
      setCargando(true);

      const params = {
        page: paginaSolicitada,
        page_size: tamanoPagina,
      };

      Object.entries(filtrosActuales).forEach(
        ([clave, valor]) => {
          if (String(valor || "").trim()) {
            params[clave] = valor;
          }
        }
      );

      const response = await api.get(
        "/auditoria/",
        { params }
      );

      setRegistros(
        response.data?.results || []
      );

      setTotal(
        Number(response.data?.count || 0)
      );
    } catch (error) {
      console.error(
        "Error cargando auditoría:",
        error
      );

      setRegistros([]);
      setTotal(0);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (esSuperadmin) {
      cargarRegistros(1);
    }
  }, []);

  const cambiarFiltro = (campo, valor) => {
    setFiltros((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const buscar = () => {
    setPagina(1);
    cargarRegistros(1);
  };

  const limpiarFiltros = () => {
    const filtrosLimpios = {
      buscar: "",
      usuario: "",
      modulo: "",
      accion: "",
      fecha_desde: "",
      fecha_hasta: "",
    };

    setFiltros(filtrosLimpios);
    setPagina(1);
    cargarRegistros(1, filtrosLimpios);
  };

  const cambiarPagina = (nuevaPagina) => {
    if (
      nuevaPagina < 1 ||
      nuevaPagina > totalPaginas ||
      nuevaPagina === pagina
    ) {
      return;
    }

    setPagina(nuevaPagina);
    cargarRegistros(nuevaPagina);
  };

  if (!esSuperadmin) {
    return (
      <div className="mx-auto flex min-h-[420px] max-w-2xl items-center justify-center px-4">
        <div className="w-full rounded-[28px] border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-red-100 bg-red-50 text-red-600">
            <FiShield size={30} />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold text-slate-800">
            Acceso restringido
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            El historial de movimientos solo está
            disponible para el Superadministrador.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white/80 shadow-sm backdrop-blur-md">
        <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-emerald-50/40 px-5 py-5 md:px-7">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-15 w-15 min-h-15 min-w-15 items-center justify-center rounded-3xl border border-emerald-100 bg-emerald-50 text-emerald-700 shadow-sm">
                <FiTerminal size={27} />
              </div>

              <div>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold tracking-[0.16em] text-emerald-600">
                    SERVER AUDIT CONSOLE
                  </span>

                  <span className="rounded-full border border-violet-100 bg-violet-50 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-violet-700">
                    SUPERADMIN
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
                  Consola de movimientos
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Registro técnico de acciones realizadas
                  dentro del sistema.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => cargarRegistros(1)}
              disabled={cargando}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiRefreshCw
                className={
                  cargando ? "animate-spin" : ""
                }
                size={17}
              />
              Sincronizar
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between md:px-7">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]" />
            Servidor de auditoría en línea
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500">
            PS C:\Sistema\Auditoria&gt; logs --total={total}
          </div>
        </div>
      </section>

      <section className="rounded-[30px] border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-md md:p-6">
        <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700">
            <FiFilter size={18} />
          </div>

          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.13em] text-slate-400">
              QUERY PARAMETERS
            </p>

            <h2 className="font-extrabold text-slate-800">
              Filtros de consulta
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          <label className="xl:col-span-2">
            <span className="mb-1.5 block font-mono text-[11px] font-bold text-slate-500">
              SEARCH_QUERY
            </span>

            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

              <input
                value={filtros.buscar}
                onChange={(event) =>
                  cambiarFiltro(
                    "buscar",
                    event.target.value
                  )
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    buscar();
                  }
                }}
                placeholder="Usuario, acción o detalle..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
              />
            </div>
          </label>

          <label>
            <span className="mb-1.5 block font-mono text-[11px] font-bold text-slate-500">
              USER
            </span>

            <input
              value={filtros.usuario}
              onChange={(event) =>
                cambiarFiltro(
                  "usuario",
                  event.target.value
                )
              }
              placeholder="Ej. admin"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
            />
          </label>

          <label>
            <span className="mb-1.5 block font-mono text-[11px] font-bold text-slate-500">
              MODULE
            </span>

            <select
              value={filtros.modulo}
              onChange={(event) =>
                cambiarFiltro(
                  "modulo",
                  event.target.value
                )
              }
              className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
            >
              <option value="">
                Todos los módulos
              </option>

              {MODULOS.slice(1).map((modulo) => (
                <option
                  key={modulo}
                  value={modulo}
                >
                  {modulo}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1.5 block font-mono text-[11px] font-bold text-slate-500">
              ACTION
            </span>

            <select
              value={filtros.accion}
              onChange={(event) =>
                cambiarFiltro(
                  "accion",
                  event.target.value
                )
              }
              className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
            >
              <option value="">
                Todas las acciones
              </option>

              {ACCIONES.slice(1).map((accion) => (
                <option
                  key={accion}
                  value={accion}
                >
                  {accion}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-1.5 block font-mono text-[11px] font-bold text-slate-500">
              DATE_FROM
            </span>

            <input
              type="date"
              value={filtros.fecha_desde}
              onChange={(event) =>
                cambiarFiltro(
                  "fecha_desde",
                  event.target.value
                )
              }
              className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
            />
          </label>

          <label>
            <span className="mb-1.5 block font-mono text-[11px] font-bold text-slate-500">
              DATE_TO
            </span>

            <input
              type="date"
              value={filtros.fecha_hasta}
              onChange={(event) =>
                cambiarFiltro(
                  "fecha_hasta",
                  event.target.value
                )
              }
              className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-50"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={limpiarFiltros}
            className="cursor-pointer rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
          >
            Limpiar consola
          </button>

          <button
            type="button"
            onClick={buscar}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <FiSearch size={16} />
            Ejecutar consulta
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white/80 shadow-sm backdrop-blur-md">
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.13em] text-emerald-600">
              LIVE EVENT STREAM
            </p>

            <h2 className="mt-1 font-extrabold text-slate-800">
              Movimientos registrados
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Solo se muestran acciones exitosas del sistema.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            <FiActivity />
            {total} evento(s)
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full">
            <thead className="border-b border-slate-200 bg-slate-100/80 text-left">
              <tr>
                <th className="px-5 py-4 font-mono text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  Timestamp
                </th>
                <th className="px-5 py-4 font-mono text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  Usuario
                </th>
                <th className="px-5 py-4 font-mono text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  Acción
                </th>
                <th className="px-5 py-4 font-mono text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  Módulo
                </th>
                <th className="px-5 py-4 font-mono text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  Detalle
                </th>
                <th className="px-5 py-4 font-mono text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  Client IP
                </th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-16 text-center"
                  >
                    <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 font-mono text-sm text-slate-600">
                      <FiRefreshCw className="animate-spin text-emerald-600" />
                      Consultando registros...
                    </div>
                  </td>
                </tr>
              ) : registros.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-16 text-center"
                  >
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-slate-400">
                        <FiClock size={24} />
                      </div>

                      <p className="mt-4 font-bold text-slate-700">
                        No hay movimientos para mostrar
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        Ajusta los filtros o realiza una
                        nueva acción en el sistema.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                registros.map((registro) => (
                  <tr
                    key={registro.id}
                    className="border-b border-slate-100 transition last:border-0 hover:bg-emerald-50/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-600">
                        <FiClock className="text-emerald-600" />
                        {registro.fecha_legible}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-600">
                          <FiUser size={16} />
                        </div>

                        <span className="text-sm font-bold text-slate-700">
                          {registro.usuario}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${obtenerClaseAccion(
                          registro.accion
                        )}`}
                      >
                        {registro.accion}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-sm font-semibold text-slate-600">
                        {registro.modulo}
                      </span>
                    </td>

                    <td className="max-w-[360px] px-5 py-4">
                      <p className="text-sm leading-5 text-slate-500">
                        {registro.detalle || "Sin detalle"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-500">
                        {registro.direccion_ip || "—"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-7">
          <p className="font-mono text-xs text-slate-500">
            PAGE {pagina} / {totalPaginas}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => cambiarPagina(pagina - 1)}
              disabled={pagina <= 1 || cargando}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
              title="Página anterior"
            >
              <FiChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => cambiarPagina(pagina + 1)}
              disabled={
                pagina >= totalPaginas || cargando
              }
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
              title="Página siguiente"
            >
              <FiChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AuditoriaPage;