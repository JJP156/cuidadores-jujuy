'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function BuscadorCuidadores() {
  const [cuidadores, setCuidadores] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [calle, setCalle] = useState('');
  const [barrio, setBarrio] = useState('');
  const [localidad, setLocalidad] = useState('');

  async function cargarCuidadores() {
    const { data } = await supabase
      .from('cuidadores')
      .select('*')
      .order('apellido', { ascending: true });
    if (data) setCuidadores(data);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarCuidadores();
  }, []);

  const tPersona = busqueda.toLowerCase().replace(/\./g, '').trim();
  const tCalle = calle.toLowerCase().trim();
  const tBarrio = barrio.toLowerCase().trim();
  const tLocalidad = localidad.toLowerCase().trim();

  const hayBusquedaValida =
    tPersona.length >= 5 ||
    tCalle.length >= 5 ||
    tBarrio.length >= 5 ||
    tLocalidad.length >= 5;

  function empiezaCon(textoCompleto, filtro) {
    if (filtro.length < 5) return true;
    const palabras = textoCompleto.toLowerCase().split(/[\s,.-]+/);
    return (
      textoCompleto.toLowerCase().startsWith(filtro) ||
      palabras.some((p) => p.startsWith(filtro))
    );
  }

  // Genera el mapa incrustado usando coordenadas si existen, o la dirección en Jujuy
  function obtenerMapaIncrustado(cuidador) {
    const url = new URL('/maps', 'https://google.com');
    const consulta =
      cuidador.latitud && cuidador.longitud
        ? `${cuidador.latitud},${cuidador.longitud}`
        : `${cuidador.direccion}, Jujuy, Argentina`;
    url.searchParams.set('q', consulta);
    url.searchParams.set('z', '16');
    url.searchParams.set('output', 'embed');
    return url.toString();
  }

  const resultados = !hayBusquedaValida
    ? []
    : cuidadores.filter((c) => {
        const dniLimpio = c.dni.replace(/\./g, '');

        const coincidePersona =
          tPersona.length < 5 ||
          empiezaCon(c.apellido, tPersona) ||
          empiezaCon(c.nombre, tPersona) ||
          dniLimpio.startsWith(tPersona);

        const coincideCalle = empiezaCon(c.direccion, tCalle);
        const coincideBarrio = empiezaCon(c.direccion, tBarrio);
        const coincideLocalidad = empiezaCon(c.direccion, tLocalidad);

        return coincidePersona && coincideCalle && coincideBarrio && coincideLocalidad;
      });

  return (
    <main className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Buscador de Cuidadores Domiciliarios</h1>
        <Link href="/admin" className="text-sm bg-gray-800 text-white px-4 py-2 rounded">
          Acceso Admin
        </Link>
      </div>

      {/* Cuadro de búsqueda personal */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar por Apellido, Nombre o DNI (mín. 5 caracteres)..."
          className="border p-3 rounded w-full"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {/* Cuadros separados de ubicación */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <input
          type="text"
          placeholder="Calle (mín. 5 letras)..."
          className="border p-3 rounded w-full"
          value={calle}
          onChange={(e) => setCalle(e.target.value)}
        />
        <input
          type="text"
          placeholder="Barrio (mín. 5 letras)..."
          className="border p-3 rounded w-full"
          value={barrio}
          onChange={(e) => setBarrio(e.target.value)}
        />
        <input
          type="text"
          placeholder="Localidad (mín. 5 letras)..."
          className="border p-3 rounded w-full"
          value={localidad}
          onChange={(e) => setLocalidad(e.target.value)}
        />
      </div>

      {/* Resultados con mapa incrustado a la derecha */}
      <div className="grid gap-4">
        {!hayBusquedaValida ? (
          <p className="text-gray-500 text-center py-8">
            Escribí al menos 5 letras o números en cualquiera de los campos para buscar.
          </p>
        ) : resultados.length > 0 ? (
          resultados.map((c) => (
            <div
              key={c.id}
              className="border p-4 rounded shadow-sm flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4"
            >
              <div className="flex-1">
                <h2 className="font-bold text-lg">
                  {c.apellido}, {c.nombre}
                </h2>
                <p className="text-sm text-gray-600">
                  DNI: {c.dni} • Profesión: {c.profesion}
                </p>
                <p className="text-sm mt-1">📍 {c.direccion}</p>
              </div>

              {/* Cuadro pequeño de mapa al lado de los datos */}
              <div className="w-full md:w-72 h-44 rounded overflow-hidden border shrink-0">
                <iframe
                  title={`Mapa de ${c.nombre} ${c.apellido}`}
                  src={obtenerMapaIncrustado(c)}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          ))
        ) : (
          <p className="text-gray-500 text-center py-8">
            No se encontraron cuidadores con esos criterios.
          </p>
        )}
      </div>
    </main>
  );
}
