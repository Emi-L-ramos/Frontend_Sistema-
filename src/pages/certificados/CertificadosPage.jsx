import {
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    FiArrowLeft,
    FiEdit2,
    FiEye,
    FiFileText,
    FiPlus,
    FiPrinter,
    FiSave,
    FiSearch,
    FiSettings,
    FiX,
} from "react-icons/fi";

import Swal from "sweetalert2";

import api from "../../api/axios";


const obtenerMensajeError = (error) => {
    const data = error.response?.data;

    if (typeof data?.detail === "string") {
        return data.detail;
    }

    if (typeof data === "string") {
        return data;
    }

    return (
        error.message
        || "Ocurrió un error inesperado."
    );
};

const obtenerMensajeErrorImpresion = async (error) => {
    const data = error.response?.data;

    if (data instanceof Blob) {
        const texto = await data.text();

        try {
            const json = JSON.parse(texto);

            return (
                json.detail
                || json.error
                || "No se pudo preparar el certificado para imprimir."
            );
        } catch {
            return (
                texto
                || "No se pudo preparar el certificado para imprimir."
            );
        }
    }

    return obtenerMensajeError(error);
};


function CertificadosPage() {
    const navigate = useNavigate();

    const [certificados, setCertificados] =
        useState([]);

    const [
        certificadosSeleccionados,
        setCertificadosSeleccionados,
    ] = useState([]);

    const [configuracion, setConfiguracion] =
        useState(null);

    const [buscarHistorial, setBuscarHistorial] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [
        mostrarConfiguracion,
        setMostrarConfiguracion,
    ] = useState(false);

    const [
        mostrarGeneracion,
        setMostrarGeneracion,
    ] = useState(false);

    const [
        certificadoSeleccionado,
        setCertificadoSeleccionado,
    ] = useState(null);

    const [
        certificadoEditando,
        setCertificadoEditando,
    ] = useState(null);

    const [formConfiguracion, setFormConfiguracion] =
        useState({
            ultimo_asiento: "",
            folio_actual: "",
        });

    const [filtros, setFiltros] =
        useState({
            desde: "",
            hasta: "",
            buscar: "",
            tipo: "normal",
            confirma_reforzamiento: false,
        });

    const [candidatos, setCandidatos] =
        useState([]);

    const [seleccionados, setSeleccionados] =
        useState([]);


    const cargarConfiguracion = async () => {
        try {
            const response = await api.get(
                "/configuracion-certificados/"
            );

            if (response.data.configurado) {
                setConfiguracion(response.data);

                setFormConfiguracion({
                    ultimo_asiento:
                        response.data.ultimo_asiento,
                    folio_actual:
                        response.data.folio_actual,
                });
            } else {
                setConfiguracion(null);
            }
        } catch (error) {
            console.error(
                "ERROR CONFIGURACIÓN:",
                error
            );
        }
    };


    const cargarCertificados = async (
        termino = ""
    ) => {
        try {
            setLoading(true);

            const response = await api.get(
                "/certificados-guardados/",
                {
                    params: termino
                        ? {
                            buscar: termino,
                        }
                        : {},
                }
            );

            const resultado = response.data;

            const lista = Array.isArray(resultado)
                ? resultado
                : resultado.results || [];

            setCertificados(lista);

            const idsDisponibles = new Set(
                lista
                    .filter(
                        (certificado) =>
                            certificado.puede_imprimir
                    )
                    .map(
                        (certificado) => certificado.id
                    )
            );

            setCertificadosSeleccionados(
                (seleccionActual) =>
                    seleccionActual.filter(
                        (id) => idsDisponibles.has(id)
                    )
            );
        } catch (error) {
            Swal.fire(
                "Error",
                obtenerMensajeError(error),
                "error"
            );
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        cargarConfiguracion();
        cargarCertificados();
    }, []);


    const guardarConfiguracion = async () => {
        if (
            !formConfiguracion.ultimo_asiento
            || !formConfiguracion.folio_actual
        ) {
            Swal.fire(
                "Datos requeridos",
                "Ingrese el último asiento y el folio actual.",
                "info"
            );

            return;
        }

        try {
            setLoading(true);

            const response = await api.post(
                "/configuracion-certificados/",
                {
                    ultimo_asiento: Number(
                        formConfiguracion
                            .ultimo_asiento
                    ),

                    folio_actual: Number(
                        formConfiguracion
                            .folio_actual
                    ),
                }
            );

            setConfiguracion(response.data);

            setMostrarConfiguracion(false);

            Swal.fire(
                "Configuración guardada",
                "La numeración fue registrada correctamente.",
                "success"
            );
        } catch (error) {
            Swal.fire(
                "Error",
                obtenerMensajeError(error),
                "error"
            );
        } finally {
            setLoading(false);
        }
    };


    const abrirConfiguracion = () => {
        setFormConfiguracion({
            ultimo_asiento:
                configuracion?.ultimo_asiento || "",

            folio_actual:
                configuracion?.folio_actual || "",
        });

        setMostrarConfiguracion(true);
    };


    const abrirGeneracion = () => {
        if (!configuracion) {
            Swal.fire(
                "Configuración requerida",
                "Primero registre el último asiento y folio utilizados.",
                "info"
            );

            abrirConfiguracion();

            return;
        }

        setFiltros({
            desde: "",
            hasta: "",
            buscar: "",
            tipo: "normal",
            confirma_reforzamiento: false,
        });

        setCandidatos([]);
        setSeleccionados([]);
        setMostrarGeneracion(true);
    };


    const buscarCandidatos = async () => {
        const buscar = filtros.buscar.trim();

        if (
            !buscar
            && (
                !filtros.desde
                || !filtros.hasta
            )
        ) {
            Swal.fire(
                "Datos requeridos",
                "Busque un estudiante o seleccione ambas fechas.",
                "info"
            );

            return;
        }

        if (
            filtros.desde
            && filtros.hasta
            && filtros.desde > filtros.hasta
        ) {
            Swal.fire(
                "Fechas incorrectas",
                "La fecha desde no puede ser mayor que la fecha hasta.",
                "info"
            );

            return;
        }

        try {
            setLoading(true);

            const params = buscar
                ? {
                    buscar,
                }
                : {
                    desde: filtros.desde,
                    hasta: filtros.hasta,
                };

            const response = await api.get(
                "/certificados-candidatos/",
                {
                    params,
                }
            );

            setCandidatos(response.data);
            setSeleccionados([]);

            if (response.data.length === 0) {
                Swal.fire(
                    "Sin resultados",
                    "No se encontraron estudiantes elegibles.",
                    "info"
                );
            }
        } catch (error) {
            Swal.fire(
                "Error",
                obtenerMensajeError(error),
                "error"
            );
        } finally {
            setLoading(false);
        }
    };


    const cambiarSeleccion = (
        matriculaId
    ) => {
        setSeleccionados(
            (seleccionActual) => {
                if (
                    seleccionActual.includes(
                        matriculaId
                    )
                ) {
                    return seleccionActual.filter(
                        (id) => id !== matriculaId
                    );
                }

                return [
                    ...seleccionActual,
                    matriculaId,
                ];
            }
        );
    };


    const seleccionarTodos = () => {
        const idsDisponibles = candidatos
            .filter(
                (item) =>
                    !item.ya_tiene_certificado
            )
            .map(
                (item) => item.matricula_id
            );

        setSeleccionados(idsDisponibles);
    };


    const generarCertificados = async () => {
        if (seleccionados.length === 0) {
            Swal.fire(
                "Sin estudiantes",
                "Seleccione al menos un estudiante.",
                "info"
            );

            return;
        }

        if (
            filtros.tipo === "reforzamiento"
            && !filtros.confirma_reforzamiento
        ) {
            Swal.fire(
                "Confirmación requerida",
                "Confirme que los estudiantes realizaron al menos 8 horas de reforzamiento.",
                "info"
            );

            return;
        }

        const confirmacion = await Swal.fire({
            title: (
                "¿Generar certificados?"
            ),

            html: (
                `Se generarán <strong>`
                + `${seleccionados.length}`
                + `</strong> certificado(s).`
                + `<br>Asiento inicial: `
                + `<strong>`
                + `${configuracion.siguiente_asiento}`
                + `</strong>`
                + `<br>Folio inicial: `
                + `<strong>`
                + `${configuracion.siguiente_folio}`
                + `</strong>`
            ),

            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Generar",
            cancelButtonText: "Cancelar",
        });

        if (!confirmacion.isConfirmed) {
            return;
        }

        try {
            setLoading(true);

            const response = await api.post(
                "/certificados-generar/",
                {
                    matricula_ids: seleccionados,

                    tipo: filtros.tipo,

                    confirma_reforzamiento:
                        filtros
                            .confirma_reforzamiento,

                    asiento_inicial:
                        configuracion
                            .siguiente_asiento,

                    folio_inicial:
                        configuracion
                            .siguiente_folio,
                }
            );

            await cargarConfiguracion();
            await cargarCertificados();

            setMostrarGeneracion(false);

            Swal.fire(
                "Certificados generados",
                `Se guardaron ${response.data.length} certificado(s).`,
                "success"
            );
        } catch (error) {
            await cargarConfiguracion();

            Swal.fire(
                "No se generaron",
                obtenerMensajeError(error),
                "error"
            );
        } finally {
            setLoading(false);
        }
    };


    const guardarEdicion = async () => {
        if (
            !certificadoEditando
                ?.numero_asiento
            || !certificadoEditando
                ?.numero_folio
        ) {
            Swal.fire(
                "Datos requeridos",
                "Ingrese asiento y folio.",
                "info"
            );

            return;
        }

        try {
            setLoading(true);

            await api.patch(
                `/certificados/`
                + `${certificadoEditando.id}/`,
                {
                    numero_asiento: Number(
                        certificadoEditando
                            .numero_asiento
                    ),

                    numero_folio: Number(
                        certificadoEditando
                            .numero_folio
                    ),
                }
            );

            setCertificadoEditando(null);

            await cargarCertificados(
                buscarHistorial
            );

            Swal.fire(
                "Certificado actualizado",
                "La numeración fue corregida.",
                "success"
            );
        } catch (error) {
            Swal.fire(
                "Error",
                obtenerMensajeError(error),
                "error"
            );
        } finally {
            setLoading(false);
        }
    };

    const abrirVentanaImpresion = () => {
    const ventana = window.open(
        "",
        "_blank",
        "width=1100,height=800"
    );

    if (!ventana) {
        Swal.fire(
            "Ventana bloqueada",
            "Permite las ventanas emergentes para poder imprimir.",
            "warning"
        );

        return null;
    }

    ventana.document.write(`
        <title>Preparando impresión...</title>
        <div style="font-family: Arial; padding: 24px;">
            Preparando certificado para imprimir...
        </div>
    `);

    ventana.document.close();

    return ventana;
};


const mostrarPdfEnImpresion = (
    ventana,
    blob
) => {
    const urlPdf = window.URL.createObjectURL(blob);

    ventana.document.open();

    ventana.document.write(`
        <html>
            <head>
                <title>Imprimir certificados</title>
            </head>

            <body style="margin:0; overflow:hidden;">
                <iframe
                    id="documento-pdf"
                    src="${urlPdf}"
                    style="border:0; width:100vw; height:100vh;"
                ></iframe>
            </body>
        </html>
    `);

    ventana.document.close();

    const iframe = ventana.document.getElementById(
        "documento-pdf"
    );

    iframe.onload = () => {
        setTimeout(() => {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
        }, 700);
    };

    ventana.addEventListener(
        "beforeunload",
        () => window.URL.revokeObjectURL(urlPdf),
        { once: true }
    );
};


   const imprimirCertificado = async (
    certificado
) => {
    if (!certificado.puede_imprimir) {
        Swal.fire(
            "Crédito pendiente",
            certificado.motivo_bloqueo || (
                "El certificado no puede imprimirse "
                + "hasta cancelar el crédito."
            ),
            "warning"
        );

        return;
    }

    const ventana = abrirVentanaImpresion();

    if (!ventana) return;

    try {
        const response = await api.get(
            `/certificados/${certificado.id}/imprimir-directo/`,
            {
                responseType: "blob",
            }
        );

        mostrarPdfEnImpresion(
            ventana,
            response.data
        );
    } catch (error) {
        ventana.close();

        Swal.fire(
            "Error",
            obtenerMensajeError(error),
            "error"
        );
    }
};


    const seleccionarCertificado = (
        certificadoId
    ) => {
        const certificado = certificados.find(
            (item) => item.id === certificadoId
        );

        if (certificado && !certificado.puede_imprimir) {
            Swal.fire(
                "Crédito pendiente",
                certificado.motivo_bloqueo,
                "info"
            );
            return;
        }

        setCertificadosSeleccionados(
            (seleccionActual) => {
                if (
                    seleccionActual.includes(
                        certificadoId
                    )
                ) {
                    return seleccionActual.filter(
                        (id) => id !== certificadoId
                    );
                }

                return [
                    ...seleccionActual,
                    certificadoId,
                ];
            }
        );
    };


    const seleccionarTodosCertificados = () => {
        const idsVisibles = certificados
            .filter(
                (certificado) =>
                    certificado.puede_imprimir
            )
            .map(
                (certificado) => certificado.id
            );

        const todosSeleccionados = (
            idsVisibles.length > 0
            && idsVisibles.every(
                (id) =>
                    certificadosSeleccionados.includes(id)
            )
        );

        if (todosSeleccionados) {
            setCertificadosSeleccionados(
                (seleccionActual) =>
                    seleccionActual.filter(
                        (id) => !idsVisibles.includes(id)
                    )
            );

            return;
        }

        setCertificadosSeleccionados(
            (seleccionActual) => Array.from(
                new Set([
                    ...seleccionActual,
                    ...idsVisibles,
                ])
            )
        );
    };


    const imprimirVariosCertificados = async () => {
        if (
            certificadosSeleccionados.length === 0
        ) {
            Swal.fire(
                "Sin selección",
                "Seleccione al menos un certificado.",
                "info"
            );

            return;
        }

        try {
            setLoading(true);

            const response = await api.post(
                "/certificados/imprimir-varios/",
                {
                    certificado_ids:
                        certificadosSeleccionados,
                },
                {
                    responseType: "blob",
                }
            );

            const blob = response.data;

            const url = (
                window.URL.createObjectURL(blob)
            );

            const enlace = (
                document.createElement("a")
            );

            enlace.href = url;
            enlace.download = (
                "certificados_seleccionados.pptx"
            );

            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();

            window.URL.revokeObjectURL(url);

            Swal.fire(
                "PowerPoint generado",
                (
                    "Se descargaron "
                    + certificadosSeleccionados.length
                    + " certificado(s), dos por página."
                ),
                "success"
            );
        } catch (error) {
            console.error(
                "ERROR POWERPOINT MÚLTIPLE:",
                error
            );

            Swal.fire(
                "Error",
                "No se pudo generar el PowerPoint seleccionado.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    };

    const imprimirVariosDirecto = async () => {
    if (certificadosSeleccionados.length === 0) {
        Swal.fire(
            "Sin selección",
            "Seleccione al menos un certificado.",
            "info"
        );

        return;
    }

    const ventana = abrirVentanaImpresion();

    if (!ventana) return;

    try {
        setLoading(true);

        const response = await api.post(
            "/certificados/imprimir-varios-directo/",
            {
                certificado_ids:
                    certificadosSeleccionados,
            },
            {
                responseType: "blob",
            }
        );

        mostrarPdfEnImpresion(
            ventana,
            response.data
        );
    } catch (error) {
        ventana.close();

        Swal.fire(
            "Error",
            obtenerMensajeError(error),
            "error"
        );
    } finally {
        setLoading(false);
    }
};


    const libroEdicion = certificadoEditando
        ? (
            Math.floor(
                (
                    Number(
                        certificadoEditando
                            .numero_folio
                    ) - 1
                ) / 200
            ) + 1
        )
        : "";


    return (
        <div
            className="
                w-full
                max-w-[1500px]
                mx-auto
                px-4
                md:px-6
                py-6
                space-y-6
                min-h-full
                rounded-[2rem]
                bg-gradient-to-br
                from-slate-50
                via-white
                to-blue-50/60
            "
        >
            <header
                className="
                    bg-gradient-to-r
                    from-white
                    via-blue-50/40
                    to-amber-50/40
                    border
                    border-blue-100
                    rounded-[2rem]
                    p-6
                    shadow-[0_12px_40px_rgba(148,163,184,0.12)]
                    flex
                    flex-col
                    lg:flex-row
                    lg:items-center
                    lg:justify-between
                    gap-5
                "
            >
                <div
                    className="
                        flex
                        items-center
                        gap-4
                    "
                >
                    <button
                        type="button"
                       onClick={() =>
                            navigate("/dashboard/reportes")
                        }
                        className="
                            w-11
                            h-11
                            rounded-2xl
                            bg-white/80
                            border
                            border-slate-200
                            text-slate-600
                            flex
                            items-center
                            justify-center
                            shadow-sm
                            transition
                            hover:bg-blue-50
                            hover:text-blue-700
                            hover:border-blue-200
                        "
                    >
                        <FiArrowLeft />
                    </button>

                    <div>
                        <h1
                            className="
                                text-2xl
                                md:text-3xl
                                font-extrabold
                                text-slate-900
                                tracking-tight
                            "
                        >
                            Certificados
                        </h1>

                        <p
                            className="
                                text-sm
                                text-slate-500
                                mt-1
                            "
                        >
                            Gestiona la numeración, generación e historial de certificados.
                        </p>
                    </div>
                </div>

                <div
                    className="
                        flex
                        flex-col
                        sm:flex-row
                        gap-3
                    "
                >
                    <button
                        type="button"
                        onClick={abrirConfiguracion}
                        className="
                            h-12
                            px-5
                            rounded-2xl
                            bg-white/80
                            border
                            border-blue-100
                            text-blue-700
                            font-semibold
                            flex
                            items-center
                            justify-center
                            gap-2
                            shadow-sm
                            transition
                            hover:bg-blue-50
                            hover:border-blue-200
                        "
                    >
                        <FiSettings />
                        Configurar numeración
                    </button>

                    <button
                        type="button"
                        onClick={abrirGeneracion}
                        className="
                            h-12
                            px-5
                            rounded-2xl
                            bg-amber-500
                            text-white
                            font-semibold
                            flex
                            items-center
                            justify-center
                            gap-2
                            shadow-sm
                            shadow-amber-200/60
                            transition
                            hover:bg-amber-600
                        "
                    >
                        <FiPlus />
                        Generar certificado
                    </button>
                </div>
            </header>

            {configuracion && (
                <section
                    className="
                        grid
                        grid-cols-2
                        md:grid-cols-5
                        gap-3
                    "
                >
                    <Resumen
                        titulo="Último asiento"
                        valor={
                            configuracion
                                .ultimo_asiento
                        }
                    />

                    <Resumen
                        titulo="Próximo asiento"
                        valor={
                            configuracion
                                .siguiente_asiento
                        }
                    />

                    <Resumen
                        titulo="Folio"
                        valor={
                            configuracion
                                .siguiente_folio
                        }
                    />

                    <Resumen
                        titulo="Disponibles"
                        valor={
                            configuracion
                                .espacios_disponibles
                        }
                    />

                    <Resumen
                        titulo="Libro"
                        valor={
                            configuracion
                                .numero_libro
                        }
                    />
                </section>
            )}

            {!configuracion && (
                <div
                    className="
                        bg-amber-50/70
                        border
                        border-amber-100
                        text-amber-700
                        rounded-2xl
                        p-5
                        shadow-sm
                    "
                >
                    Debe registrar el último asiento
                    y folio antes de generar certificados.
                </div>
            )}

            <section
                className="
                    bg-white/85
                    backdrop-blur-sm
                    border
                    border-slate-100
                    rounded-[2rem]
                    p-5
                    shadow-[0_12px_40px_rgba(148,163,184,0.10)]
                "
            >
                <div
                    className="
                        flex
                        flex-col
                        md:flex-row
                        gap-3
                        mb-5
                    "
                >
                    <input
                        value={buscarHistorial}
                        onChange={(event) => {
                            setBuscarHistorial(
                                event.target.value
                            );
                        }}
                        onKeyDown={(event) => {
                            if (
                                event.key === "Enter"
                            ) {
                                cargarCertificados(
                                    buscarHistorial
                                );
                            }
                        }}
                        placeholder="Buscar estudiante, cédula, asiento, folio o libro"
                        className="
                            flex-1
                            h-11
                            border
                            border-slate-200
                            rounded-2xl
                            px-4
                            bg-slate-50/70
                            text-slate-700
                            placeholder:text-slate-400
                            outline-none
                            transition
                            focus:bg-white
                            focus:border-blue-300
                            focus:ring-4
                            focus:ring-blue-100/70
                        "
                    />

                    <button
                        type="button"
                        onClick={() => {
                            cargarCertificados(
                                buscarHistorial
                            );
                        }}
                        className="
                            h-11
                            px-5
                            bg-blue-600
                            text-white
                            rounded-2xl
                            font-semibold
                            flex
                            items-center
                            justify-center
                            gap-2
                            shadow-sm
                            transition
                            hover:bg-blue-700
                        "
                    >
                        <FiSearch />
                        Buscar
                    </button>

                    <button
                        type="button"
                        onClick={imprimirVariosDirecto}
                        disabled={
                            certificadosSeleccionados.length === 0
                            || loading
                        }
                        className="
                            h-11
                            px-5
                            bg-emerald-500
                            text-white
                            rounded-2xl
                            font-semibold
                            flex
                            items-center
                            justify-center
                            gap-2
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                            shadow-sm
                            transition
                            hover:bg-emerald-600
                        "
                    >
                        <FiPrinter />
                        Imprimir seleccionados
                    </button>

                    <button
                        type="button"
                        onClick={imprimirVariosCertificados}
                        disabled={
                            certificadosSeleccionados.length
                                === 0
                            || loading
                        }
                        className="
                            h-11
                            px-5
                            bg-amber-500
                            text-white
                            rounded-2xl
                            font-semibold
                            flex
                            items-center
                            justify-center
                            gap-2
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                            shadow-sm
                            transition
                            hover:bg-amber-600
                        "
                    >
                        <FiPrinter />
                       Descargar PowerPoint

                        {certificadosSeleccionados.length
                            > 0
                            && (
                                <span>
                                    ({
                                        certificadosSeleccionados
                                            .length
                                    })
                                </span>
                            )}
                    </button>
                </div>

                <div
                    className="
                        overflow-x-auto
                        border
                        border-slate-100
                        rounded-2xl
                        bg-white
                    "
                >
                    <table className="w-full min-w-[920px] text-sm">
                        <thead
                            className="
                                bg-slate-50/90
                                text-slate-500
                                uppercase
                                text-xs
                                tracking-wide
                            "
                        >
                            <tr>
                                <th className="text-center p-3">
                                    <input
                                        type="checkbox"
                                        checked={
                                            certificados.some(
                                                (certificado) =>
                                                    certificado.puede_imprimir
                                            )
                                            && certificados
                                                .filter(
                                                    (certificado) =>
                                                        certificado.puede_imprimir
                                                )
                                                .every(
                                                (certificado) =>
                                                    certificadosSeleccionados
                                                        .includes(
                                                            certificado.id
                                                        )
                                            )
                                        }
                                        onChange={
                                            seleccionarTodosCertificados
                                        }
                                        aria-label="Seleccionar todos los certificados"
                                    />
                                </th>

                                <th className="text-left p-3">
                                    Estudiante
                                </th>

                                <th className="text-left p-3">
                                    Finalización
                                </th>

                                <th className="text-left p-3">
                                    Asiento
                                </th>

                                <th className="text-left p-3">
                                    Folio
                                </th>

                                <th className="text-left p-3">
                                    Libro
                                </th>

                                <th className="text-left p-3">
                                    Tipo
                                </th>

                                <th className="text-left p-3">
                                    Opciones
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {certificados.map(
                                (certificado) => (
                                    <tr
                                        key={certificado.id}
                                        className="
                                            border-t
                                            border-slate-100
                                            text-slate-600
                                            transition-colors
                                            hover:bg-blue-50/35
                                        "
                                    >
                                        <td className="text-center p-3">
                                            <input
                                                type="checkbox"
                                                disabled={
                                                    !certificado
                                                        .puede_imprimir
                                                }
                                                checked={
                                                    certificadosSeleccionados
                                                        .includes(
                                                            certificado.id
                                                        )
                                                }
                                                onChange={() => {
                                                    seleccionarCertificado(
                                                        certificado.id
                                                    );
                                                }}
                                                aria-label={
                                                    `Seleccionar certificado ${certificado.numero_asiento}`
                                                }
                                            />
                                        </td>

                                        <td className="p-3 font-semibold text-slate-800">
                                            <div>
                                                {
                                                    certificado
                                                        .estudiante_nombre
                                                }
                                            </div>

                                            {certificado
                                                .credito_pendiente
                                                && (
                                                    <span className="mt-1 inline-flex rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 ring-1 ring-red-100">
                                                        Crédito pendiente
                                                    </span>
                                                )}
                                        </td>

                                        <td className="p-3">
                                            {
                                                certificado
                                                    .fecha_finalizacion
                                            }
                                        </td>

                                        <td className="p-3">
                                            {
                                                certificado
                                                    .numero_asiento
                                            }
                                        </td>

                                        <td className="p-3">
                                            {
                                                certificado
                                                    .numero_folio
                                            }
                                        </td>

                                        <td className="p-3">
                                            {
                                                certificado
                                                    .numero_libro
                                            }
                                        </td>

                                        <td className="p-3">
                                            {
                                                certificado
                                                    .tipo_nombre
                                            }
                                        </td>

                                        <td className="p-3">
                                            <div
                                                className="
                                                    flex
                                                    gap-2
                                                "
                                            >
                                                <BotonIcono
                                                    titulo="Ver"
                                                    color="blue"
                                                    onClick={() => {
                                                        setCertificadoSeleccionado(
                                                            certificado
                                                        );
                                                    }}
                                                >
                                                    <FiEye />
                                                </BotonIcono>

                                                <BotonIcono
                                                    titulo={
                                                        certificado
                                                            .puede_imprimir
                                                            ? "Imprimir"
                                                            : "Bloqueado por crédito pendiente"
                                                    }
                                                    color="green"
                                                    disabled={
                                                        !certificado
                                                            .puede_imprimir
                                                    }
                                                    onClick={() => {
                                                        imprimirCertificado(
                                                            certificado
                                                        );
                                                    }}
                                                >
                                                    <FiPrinter />
                                                </BotonIcono>

                                                <BotonIcono
                                                    titulo="Editar"
                                                    color="amber"
                                                    onClick={() => {
                                                        setCertificadoEditando({
                                                            ...certificado,
                                                        });
                                                    }}
                                                >
                                                    <FiEdit2 />
                                                </BotonIcono>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            )}
                        </tbody>
                    </table>

                    {!loading
                        && certificados.length === 0
                        && (
                            <div
                                className="
                                    text-center
                                    p-10
                                    text-slate-500
                                "
                            >
                                No hay certificados guardados.
                            </div>
                        )}
                </div>
            </section>

            {mostrarConfiguracion && (
                <Modal
                    titulo="Configurar numeración"
                    onClose={() => {
                        setMostrarConfiguracion(
                            false
                        );
                    }}
                >
                    <div className="space-y-4">
                        <Campo
                            label="Último número de asiento utilizado"
                            type="number"
                            value={
                                formConfiguracion
                                    .ultimo_asiento
                            }
                            onChange={(event) => {
                                setFormConfiguracion({
                                    ...formConfiguracion,
                                    ultimo_asiento:
                                        event.target.value,
                                });
                            }}
                        />

                        <Campo
                            label="Folio actual"
                            type="number"
                            value={
                                formConfiguracion
                                    .folio_actual
                            }
                            onChange={(event) => {
                                setFormConfiguracion({
                                    ...formConfiguracion,
                                    folio_actual:
                                        event.target.value,
                                });
                            }}
                        />

                        <button
                            type="button"
                            disabled={loading}
                            onClick={guardarConfiguracion}
                            className="
                                w-full
                                h-12
                                rounded-2xl
                                bg-blue-600
                                text-white
                                font-semibold
                                flex
                                items-center
                                justify-center
                                gap-2
                                transition
                                hover:bg-blue-700
                                disabled:opacity-50
                            "
                        >
                            <FiSave />
                            Guardar configuración
                        </button>
                    </div>
                </Modal>
            )}

            {mostrarGeneracion && (
                <Modal
                    titulo="Generar certificados"
                    grande
                    onClose={() => {
                        setMostrarGeneracion(false);
                    }}
                >
                    <div className="space-y-5">
                        <div
                            className="
                                grid
                                grid-cols-1
                                md:grid-cols-3
                                gap-3
                            "
                        >
                            <Campo
                                label="Fecha desde"
                                type="date"
                                value={filtros.desde}
                                onChange={(event) => {
                                    setFiltros({
                                        ...filtros,
                                        desde:
                                            event.target.value,
                                        buscar: "",
                                    });
                                }}
                            />

                            <Campo
                                label="Fecha hasta"
                                type="date"
                                value={filtros.hasta}
                                onChange={(event) => {
                                    setFiltros({
                                        ...filtros,
                                        hasta:
                                            event.target.value,
                                        buscar: "",
                                    });
                                }}
                            />

                            <Campo
                                label="Estudiante o cédula"
                                value={filtros.buscar}
                                onChange={(event) => {
                                    setFiltros({
                                        ...filtros,
                                        buscar:
                                            event.target.value,
                                        desde: "",
                                        hasta: "",
                                    });
                                }}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={buscarCandidatos}
                            disabled={loading}
                            className="
                                w-full
                                h-11
                                rounded-2xl
                                bg-blue-600
                                text-white
                                font-semibold
                                flex
                                justify-center
                                items-center
                                gap-2
                                transition
                                hover:bg-blue-700
                                disabled:opacity-50
                            "
                        >
                            <FiSearch />
                            Buscar estudiantes
                        </button>

                        <div
                            className="
                                grid
                                grid-cols-1
                                md:grid-cols-2
                                gap-4
                                p-4
                                rounded-2xl
                                bg-amber-50
                                border
                                border-amber-200
                            "
                        >
                            <label>
                                <span
                                    className="
                                        block
                                        text-sm
                                        font-semibold
                                        mb-2
                                    "
                                >
                                    Tipo de certificado
                                </span>

                                <select
                                    value={filtros.tipo}
                                    onChange={(event) => {
                                        setFiltros({
                                            ...filtros,

                                            tipo:
                                                event
                                                    .target
                                                    .value,

                                            confirma_reforzamiento:
                                                false,
                                        });
                                    }}
                                    className="
                                        w-full
                                        h-11
                                        px-3
                                        border
                                        rounded-xl
                                        bg-white
                                    "
                                >
                                    <option value="normal">
                                        Curso Principiante
                                    </option>

                                    <option value="reforzamiento">
                                        Principiante con reforzamiento
                                    </option>
                                </select>
                            </label>

                            <div className="text-sm space-y-1">
                                <p>
                                    <strong>
                                        Asiento inicial:
                                    </strong>{" "}
                                    {
                                        configuracion
                                            ?.siguiente_asiento
                                    }
                                </p>

                                <p>
                                    <strong>
                                        Folio inicial:
                                    </strong>{" "}
                                    {
                                        configuracion
                                            ?.siguiente_folio
                                    }
                                </p>

                                <p>
                                    <strong>
                                        Libro:
                                    </strong>{" "}
                                    {
                                        configuracion
                                            ?.numero_libro
                                    }
                                </p>
                            </div>

                            {filtros.tipo
                                === "reforzamiento"
                                && (
                                    <label
                                        className="
                                            md:col-span-2
                                            flex
                                            items-start
                                            gap-3
                                        "
                                    >
                                        <input
                                            type="checkbox"
                                            checked={
                                                filtros
                                                    .confirma_reforzamiento
                                            }
                                            onChange={(event) => {
                                                setFiltros({
                                                    ...filtros,

                                                    confirma_reforzamiento:
                                                        event
                                                            .target
                                                            .checked,
                                                });
                                            }}
                                            className="mt-1"
                                        />

                                        <span className="text-sm">
                                            Confirmo que los estudiantes
                                            seleccionados realizaron al
                                            menos 8 horas de
                                            reforzamiento.
                                        </span>
                                    </label>
                                )}
                        </div>

                        {candidatos.length > 0 && (
                            <>
                                <div
                                    className="
                                        flex
                                        justify-between
                                        items-center
                                    "
                                >
                                    <span className="font-semibold">
                                        Seleccionados:{" "}
                                        {seleccionados.length}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={seleccionarTodos}
                                        className="
                                            text-blue-700
                                            font-semibold
                                        "
                                    >
                                        Seleccionar disponibles
                                    </button>
                                </div>

                                <div
                                    className="
                                        max-h-72
                                        overflow-y-auto
                                        border
                                        rounded-2xl
                                    "
                                >
                                    {candidatos.map(
                                        (item) => (
                                            <label
                                                key={
                                                    item
                                                        .matricula_id
                                                }
                                                className={`
                                                    flex
                                                    items-start
                                                    gap-3
                                                    p-4
                                                    border-b
                                                    ${
                                                        item
                                                            .ya_tiene_certificado
                                                            ? "opacity-50 bg-slate-50"
                                                            : "cursor-pointer"
                                                    }
                                                `}
                                            >
                                                <input
                                                    type="checkbox"
                                                    disabled={
                                                        item
                                                            .ya_tiene_certificado
                                                    }
                                                    checked={
                                                        seleccionados
                                                            .includes(
                                                                item
                                                                    .matricula_id
                                                            )
                                                    }
                                                    onChange={() => {
                                                        cambiarSeleccion(
                                                            item
                                                                .matricula_id
                                                        );
                                                    }}
                                                    className="mt-1"
                                                />

                                                <div className="flex-1">
                                                    <p className="font-bold">
                                                        {
                                                            item
                                                                .estudiante
                                                        }
                                                    </p>

                                                    <p
                                                        className="
                                                            text-sm
                                                            text-slate-500
                                                        "
                                                    >
                                                        {item.cedula}
                                                        {" · "}
                                                        Finalización:{" "}
                                                        {
                                                            item
                                                                .fecha_finalizacion
                                                        }
                                                        {" · "}
                                                        Teórica:{" "}
                                                        {
                                                            item
                                                                .nota_teorica
                                                        }
                                                        {" · "}
                                                        Práctica:{" "}
                                                        {
                                                            item
                                                                .nota_practica
                                                        }
                                                    </p>
                                                </div>

                                                {item
                                                    .ya_tiene_certificado
                                                    && (
                                                        <span
                                                            className="
                                                                text-xs
                                                                text-red-600
                                                                font-bold
                                                            "
                                                        >
                                                            Ya generado
                                                        </span>
                                                    )}
                                            </label>
                                        )
                                    )}
                                </div>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={generarCertificados}
                            disabled={
                                loading
                                || seleccionados.length
                                    === 0
                            }
                            className="
                                w-full
                                h-12
                                rounded-2xl
                                bg-amber-500
                                text-white
                                font-semibold
                                flex
                                items-center
                                justify-center
                                gap-2
                                disabled:opacity-50
                                transition
                                hover:bg-amber-600
                            "
                        >
                            <FiFileText />
                            Generar{" "}
                            {seleccionados.length || ""}
                            {" "}
                            certificado(s)
                        </button>
                    </div>
                </Modal>
            )}

            {certificadoSeleccionado && (
                <Modal
                    titulo="Ver certificado"
                    grande
                    onClose={() => {
                        setCertificadoSeleccionado(
                            null
                        );
                    }}
                >
                    <VistaCertificado
                        certificado={
                            certificadoSeleccionado
                        }
                    />

                    <button
                        type="button"
                        onClick={() => {
                            imprimirCertificado(
                                certificadoSeleccionado
                            );
                        }}
                        disabled={
                            !certificadoSeleccionado
                                .puede_imprimir
                        }
                        className="
                            w-full
                            h-12
                            bg-emerald-500
                            text-white
                            rounded-2xl
                            font-semibold
                            flex
                            items-center
                            justify-center
                            gap-2
                            transition
                            hover:bg-emerald-600
                            disabled:cursor-not-allowed
                            disabled:opacity-40
                        "
                    >
                        <FiPrinter />
                        Descargar para imprimir
                    </button>
                </Modal>
            )}

            {certificadoEditando && (
                <Modal
                    titulo="Editar certificado"
                    onClose={() => {
                        setCertificadoEditando(null);
                    }}
                >
                    <div className="space-y-4">
                        <Campo
                            label="Número de asiento"
                            type="number"
                            value={
                                certificadoEditando
                                    .numero_asiento
                            }
                            onChange={(event) => {
                                setCertificadoEditando({
                                    ...certificadoEditando,

                                    numero_asiento:
                                        event.target.value,
                                });
                            }}
                        />

                        <Campo
                            label="Número de folio"
                            type="number"
                            value={
                                certificadoEditando
                                    .numero_folio
                            }
                            onChange={(event) => {
                                setCertificadoEditando({
                                    ...certificadoEditando,

                                    numero_folio:
                                        event.target.value,
                                });
                            }}
                        />

                        <div
                            className="
                                bg-slate-100
                                rounded-xl
                                p-4
                            "
                        >
                            Libro calculado:{" "}
                            <strong>
                                {libroEdicion}
                            </strong>
                        </div>

                        <button
                            type="button"
                            onClick={guardarEdicion}
                            disabled={loading}
                            className="
                                w-full
                                h-12
                                bg-amber-500
                                text-white
                                rounded-2xl
                                font-semibold
                                flex
                                items-center
                                justify-center
                            gap-2
                            disabled:cursor-not-allowed
                            disabled:opacity-40
                                disabled:opacity-50
                                transition
                                hover:bg-amber-600
                            "
                        >
                            <FiSave />
                            Guardar cambios
                        </button>
                    </div>
                </Modal>
            )}
        </div>
    );
}


function Resumen({
    titulo,
    valor,
}) {
    return (
        <div
            className="
                relative
                overflow-hidden
                bg-white/85
                border
                border-blue-100/80
                rounded-[1.35rem]
                p-4
                shadow-[0_8px_25px_rgba(148,163,184,0.10)]
                transition
                hover:-translate-y-0.5
                hover:shadow-[0_12px_30px_rgba(148,163,184,0.16)]
            "
        >
            <span
                className="
                    absolute
                    -right-5
                    -top-5
                    h-16
                    w-16
                    rounded-full
                    bg-blue-50
                "
            />

            <p className="relative text-xs font-semibold uppercase tracking-wide text-slate-400">
                {titulo}
            </p>

            <p
                className="
                    text-2xl
                    font-extrabold
                    text-slate-800
                    mt-1
                    relative
                "
            >
                {valor}
            </p>
        </div>
    );
}


function Campo({
    label,
    ...propiedades
}) {
    return (
        <label className="block">
            <span
                className="
                    block
                    text-sm
                    font-semibold
                    text-slate-600
                    mb-2
                "
            >
                {label}
            </span>

            <input
                {...propiedades}
                className="
                    w-full
                    h-11
                    border
                    border-slate-200
                    rounded-2xl
                    px-4
                    bg-slate-50/70
                    text-slate-700
                    transition
                    focus:outline-none
                    focus:bg-white
                    focus:ring-4
                    focus:ring-blue-100/70
                    focus:border-blue-300
                "
            />
        </label>
    );
}


function BotonIcono({
    titulo,
    color,
    onClick,
    disabled = false,
    children,
}) {
    const colores = {
        blue: (
            "bg-blue-50 text-blue-600 hover:bg-blue-100"
        ),

        green: (
            "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
        ),

        amber: (
            "bg-amber-50 text-amber-600 hover:bg-amber-100"
        ),
    };

    return (
        <button
            type="button"
            title={titulo}
            onClick={onClick}
            disabled={disabled}
            className={`
                w-9
                h-9
                rounded-lg
                flex
                items-center
                justify-center
                transition
                hover:scale-105
                disabled:cursor-not-allowed
                disabled:opacity-35
                disabled:hover:scale-100
                ${colores[color]}
            `}
        >
            {children}
        </button>
    );
}


function Modal({
    titulo,
    onClose,
    grande = false,
    children,
}) {
    return (
        <div
            className="
                fixed
                inset-0
                z-50
                bg-slate-900/35
                backdrop-blur-sm
                p-4
                flex
                items-center
                justify-center
            "
        >
            <div
                className={`
                    bg-gradient-to-b
                    from-white
                    to-slate-50
                    w-full
                    ${
                        grande
                            ? "max-w-5xl"
                            : "max-w-lg"
                    }
                    max-h-[92vh]
                    overflow-y-auto
                    rounded-[2rem]
                    p-6
                    border
                    border-white/80
                    shadow-[0_24px_80px_rgba(15,23,42,0.18)]
                `}
            >
                <div
                    className="
                        flex
                        items-center
                        justify-between
                        gap-4
                        mb-5
                    "
                >
                    <h2
                        className="
                            text-xl
                            md:text-2xl
                            font-extrabold
                            text-slate-900
                        "
                    >
                        {titulo}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            w-10
                            h-10
                            rounded-xl
                            bg-white
                            border
                            border-slate-200
                            text-slate-500
                            flex
                            items-center
                            justify-center
                            transition
                            hover:bg-rose-50
                            hover:text-rose-500
                            hover:border-rose-100
                        "
                    >
                        <FiX size={21} />
                    </button>
                </div>

                {children}
            </div>
        </div>
    );
}


function VistaCertificado({
    certificado,
}) {
    return (
        <div
            className="
                border-[10px]
                border-amber-500
                outline
                outline-[7px]
                outline-blue-900
                m-3
                mb-7
                p-7
                text-center
                space-y-3
            "
        >
            <h2
                className="
                    text-xl
                    font-extrabold
                "
            >
                ESCUELA DE MANEJO EL CACIQUE ADIACT
            </h2>

            <p
                className="
                    inline-block
                    bg-amber-400
                    px-10
                    py-2
                    font-bold
                "
            >
                CERTIFICA QUE:
            </p>

            <h3
                className="
                    text-xl
                    font-extrabold
                "
            >
                {
                    certificado
                        .estudiante_nombre
                        ?.toUpperCase()
                }
            </h3>

            <p>
                Cédula:{" "}
                {
                    certificado
                        .estudiante_cedula
                }
            </p>

            <p>
                Evaluación Teórica:{" "}
                {certificado.nota_teorica}
                {" puntos · "}

                Evaluación Práctica:{" "}
                {certificado.nota_practica}
                {" puntos"}
            </p>

            <p className="font-semibold">
                Registrado en el Asiento No.{" "}
                {certificado.numero_asiento}
                {" del Folio No. "}
                {certificado.numero_folio}
                {" del Libro "}
                {certificado.numero_libro}.
            </p>

            <p>
                Fecha de finalización:{" "}
                {
                    certificado
                        .fecha_finalizacion
                }
            </p>
        </div>
    );
}


export default CertificadosPage;