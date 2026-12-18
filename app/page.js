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
  const [fotoAmpliada, setFotoAmpliada] = useState(null);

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
  const tBarrio = barrio.toLowerCase().replace(/^barrio\s+/i, '').trim();
  const tLocalidad = localidad.toLowerCase().trim();

  const hayBusquedaValida =
    tPersona.length >= 5 ||
    tCalle.length >= 5 ||
    tBarrio.length >= 3 ||
    tLocalidad.length >= 5;

  function empiezaCon(textoCompleto, filtro, minimo = 5) {
    if (filtro.length < minimo) return true;
    const texto = textoCompleto.toLowerCase();
    const palabras = texto.split(/[\s,.-]+/);
    return texto.startsWith(filtro) || palabras.some((p) => p.startsWith(filtro));
  }

  function coincideMismoBarrio(direccion, filtroBarrio) {
    if (filtroBarrio.length < 3) return true;
    const dir = direccion.toLowerCase();
    const matchBarrio = dir.match(/barrio\s+([^,]+)/i);
    if (matchBarrio && matchBarrio[1]) {
      const nombreBarrio = matchBarrio[1].trim();
      return (
        nombreBarrio.startsWith(filtroBarrio) ||
        nombreBarrio.includes(filtroBarrio)
      );
    }
    return dir.includes(filtroBarrio);
  }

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
          empiezaCon(c.apellido, tPersona, 5) ||
          empiezaCon(c.nombre, tPersona, 5) ||
          dniLimpio.startsWith(tPersona);

        const coincideCalle = empiezaCon(c.direccion, tCalle, 5);
        const coincideBarrio = coincideMismoBarrio(c.direccion, tBarrio);
        const coincideLocalidad = empiezaCon(c.direccion, tLocalidad, 5);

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
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Apellido, Nombre o DNI
        </label>
        <input
          type="text"
          placeholder="Ej: Pérez Juan o 35123456"
          className="border p-3 rounded w-full"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {/* Cuadros separados de ubicación */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Calle
          </label>
          <input
            type="text"
            placeholder="Ej: Belgrano"
            className="border p-3 rounded w-full"
            value={calle}
            onChange={(e) => setCalle(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Barrio
          </label>
          <input
            type="text"
            placeholder="Ej: Cuyaya, Centro, Alto Comedero"
            className="border p-3 rounded w-full"
            value={barrio}
            onChange={(e) => setBarrio(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Localidad
          </label>
          <input
            type="text"
            placeholder="Ej: San Salvador de Jujuy"
            className="border p-3 rounded w-full"
            value={localidad}
            onChange={(e) => setLocalidad(e.target.value)}
          />
        </div>
      </div>

      {/* Resultados con foto ampliable y mapa incrustado */}
      <div className="grid gap-4">
        {!hayBusquedaValida ? (
          <p className="text-gray-500 text-center py-8">
            Completá alguno de los campos de arriba para ver los cuidadores disponibles.
          </p>
        ) : resultados.length > 0 ? (
          <>
            {tBarrio.length >= 3 && (
              <p className="text-sm text-gray-600">
                Mostrando {resultados.length} cuidador(es) en el barrio buscado:
              </p>
            )}
            {resultados.map((c) => (
              <div
                key={c.id}
                className="border p-4 rounded shadow-sm flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4"
              >
                <div className="flex items-center gap-4 flex-1">
                  {c.foto_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        setFotoAmpliada({
                          url: c.foto_url,
                          nombre: `${c.apellido}, ${c.nombre}`
                        })
                      }
                      title="Hacé clic para ampliar la foto"
                      className="shrink-0 group relative cursor-zoom-in"
                    >
                      <img
                        src={c.foto_url}
                        alt={`${c.nombre} ${c.apellido}`}
                        className="w-20 h-20 rounded-full object-cover border transition-transform group-hover:scale-105"
                      />
                    </button>
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-xl shrink-0">
                      {c.nombre?.charAt(0)}
                      {c.apellido?.charAt(0)}
                    </div>
                  )}

                  <div>
                    <h2 className="font-bold text-lg">
                      {c.apellido}, {c.nombre}
                    </h2>
                    <p className="text-sm text-gray-600">
                      DNI: {c.dni} • Profesión: {c.profesion}
                    </p>
                    <p className="text-sm mt-1">📍 {c.direccion}</p>
                  </div>
                </div>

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
            ))}
          </>
        ) : (
          <p className="text-gray-500 text-center py-8">
            No se encontraron cuidadores con esos criterios.
          </p>
        )}
      </div>

      {/* Ventana emergente (Modal) para ver la foto ampliada */}
      {fotoAmpliada && (
        <div
          onClick={() => setFotoAmpliada(null)}
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-lg p-3 max-w-lg w-full shadow-2xl"
          >
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-bold text-gray-800">{fotoAmpliada.nombre}</h3>
              <button
                type="button"
                onClick={() => setFotoAmpliada(null)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-1 rounded text-sm font-semibold"
              >
                Cerrar ✕
              </button>
            </div>
            <img
              src={fotoAmpliada.url}
              alt={fotoAmpliada.nombre}
              className="w-full max-h-[75vh] object-contain rounded"
            />
          </div>
        </div>
      )}
    </main>
  );
}
