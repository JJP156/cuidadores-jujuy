'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function BuscadorCuidadores() {
  const [cuidadores, setCuidadores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroUbicacion, setFiltroUbicacion] = useState('');

  useEffect(() => {
    cargarCuidadores();
  }, []);

  async function cargarCuidadores() {
    const { data } = await supabase
      .from('cuidadores')
      .select('*')
      .order('apellido', { ascending: true });
    if (data) setCuidadores(data);
  }

  // Filtrado combinado por datos personales y ubicación
  const resultados = cuidadores.filter((c) => {
    const texto = busqueda.toLowerCase().replace(/\./g, '');
    const dniLimpio = c.dni.replace(/\./g, '');
    
    const coincidePersona =
      c.nombre.toLowerCase().includes(texto) ||
      c.apellido.toLowerCase().includes(texto) ||
      dniLimpio.includes(texto);

    const coincideUbicacion = c.direccion
      .toLowerCase()
      .includes(filtroUbicacion.toLowerCase());

    return coincidePersona && coincideUbicacion;
  });

  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Buscador de Cuidadores Domiciliarios</h1>
        <Link href="/admin" className="text-sm bg-gray-800 text-white px-4 py-2 rounded">
          Acceso Admin
        </Link>
      </div>

      {/* Filtros de búsqueda */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <input
          type="text"
          placeholder="Buscar por Nombre, Apellido o DNI..."
          className="border p-3 rounded w-full"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <input
          type="text"
          placeholder="Filtrar por barrio, calle o ciudad..."
          className="border p-3 rounded w-full"
          value={filtroUbicacion}
          onChange={(e) => setFiltroUbicacion(e.target.value)}
        />
      </div>

      {/* Resultados */}
      <div className="grid gap-4">
        {resultados.map((c) => (
          <div key={c.id} className="border p-4 rounded shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-bold text-lg">{c.apellido}, {c.nombre}</h2>
              <p className="text-sm text-gray-600">DNI: {c.dni} • Profesión: {c.profesion}</p>
              <p className="text-sm mt-1">📍 {c.direccion}</p>
            </div>
            <a
              href={`https://google.com{encodeURIComponent(c.direccion)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm whitespace-nowrap"
            >
              Ver en Mapa
            </a>
          </div>
        ))}
        {resultados.length === 0 && (
          <p className="text-gray-500 text-center py-8">No se encontraron cuidadores con esos criterios.</p>
        )}
      </div>
    </main>
  );
}
