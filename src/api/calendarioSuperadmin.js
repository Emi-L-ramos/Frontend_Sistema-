// src/api/CalendarioSuperadminApi.js

const API_URL = import.meta.env.VITE_API_URL || "/api";

const getHeaders = () => {
  const token = localStorage.getItem("token");

  return {
    Authorization: `Token ${token}`,
    "Content-Type": "application/json",
  };
};

const solicitudSuperadmin = async (ruta, opciones = {}) => {
  const response = await fetch(`${API_URL}${ruta}`, {
    headers: getHeaders(),
    ...opciones,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.detail ||
      "No se pudo completar la acción."
    );
  }

  return data;
};

export const cancelarBloqueSuperadmin = (calendarioId) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/cancelar-bloque/`,
    {
      method: "POST",
      body: JSON.stringify({}),
    }
  );

export const eliminarBloqueSuperadmin = (calendarioId) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/eliminar-bloque/`,
    {
      method: "POST",
      body: JSON.stringify({
        confirmacion: "ELIMINAR",
      }),
    }
  );

export const eliminarCitaSuperadmin = (calendarioId) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/eliminar/`,
    {
      method: "POST",
      body: JSON.stringify({
        confirmacion: "ELIMINAR",
      }),
    }
  );

export const forzarDisponibilidadSuperadmin = (
  calendarioId,
  motivo
) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/forzar-disponibilidad/`,
    {
      method: "POST",
      body: JSON.stringify({ motivo }),
    }
  );

export const detectarConflictosSuperadmin = (calendarioId) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/conflictos/`
  );

export const repararEstadoCitaSuperadmin = (
  calendarioId,
  estado,
  motivo
) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/reparar-estado/`,
    {
      method: "POST",
      body: JSON.stringify({
        estado,
        motivo,
      }),
    }
  );

export const obtenerHistorialCitaSuperadmin = (
  calendarioId
) =>
  solicitudSuperadmin(
    `/calendario/${calendarioId}/historial/`
  );