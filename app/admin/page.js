'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function PanelAdmin() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    dni: '',
    profesion: '',
    calle: '',
    numero: '',
    barrio: '',
    localidad: ''
  });
  const [fotoFile, setFotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [tieneCamara, setTieneCamara] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          const hayCamara = devices.some((d) => d.kind === 'videoinput');
          setTieneCamara(hayCamara);
        })
        .catch(() => setTieneCamara(false));
    }
  }, []);

  function manejarFoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function iniciarSesion(e) {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert('Error de acceso: ' + error.message);
    else setSession(data.session);
  }

  async function guardarCuidador(e) {
    e.preventDefault();
    setMensaje('Guardando datos...');

    let fotoUrlPublica = null;
    if (fotoFile) {
      setMensaje('Subiendo fotografía...');
      const extension = fotoFile.name.split('.').pop() || 'jpg';
      const nombreArchivo = `${form.dni.replace(/\D/g, '')}-${Date.now()}.${extension}`;

      const { error: errorUpload } = await supabase.storage
        .from('fotos-cuidadores')
        .upload(nombreArchivo, fotoFile, { contentType: fotoFile.type });

      if (errorUpload) {
        setMensaje('Error al subir la foto: ' + errorUpload.message);
        return;
      }

      const { data: urlData } = supabase.storage
        .from('fotos-cuidadores')
        .getPublicUrl(nombreArchivo);

      fotoUrlPublica = urlData.publicUrl;
    }

    const partesDireccion = [
      `${form.calle.trim()} ${form.numero.trim()}`.trim(),
      form.barrio.trim() ? `Barrio ${form.barrio.trim()}` : '',
      form.localidad.trim()
    ].filter(Boolean);

    const direccionCompleta = partesDireccion.join(', ');

    let lat = null, lon = null;
    try {
      const consultaGeo = `${form.calle} ${form.numero}, ${form.localidad}, Jujuy, Argentina`;
      const baseGeo = 'https://openstreetmap.org' + '/search?format=json&limit=1&q=';
      const res = await fetch(baseGeo + encodeURIComponent(consultaGeo));
      const geo = await res.json();
      if (geo && geo[0]) {
        lat = parseFloat(geo[0].lat);
        lon = parseFloat(geo[0].lon);
      }
    } catch (err) {
      console.error('No se pudo geolocalizar, se guardará solo texto.');
    }

    const { error } = await supabase.from('cuidadores').insert([
      {
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        dni: form.dni.trim(),
        profesion: form.profesion.trim(),
        direccion: direccionCompleta,
        latitud: lat,
        longitud: lon,
        foto_url: fotoUrlPublica
      }
    ]);

    if (error) {
      setMensaje('Error al guardar: ' + error.message);
    } else {
      setMensaje('✅ Cuidador registrado correctamente.');
      setForm({
        nombre: '',
        apellido: '',
        dni: '',
        profesion: '',
        calle: '',
        numero: '',
        barrio: '',
        localidad: ''
      });
      setFotoFile(null);
      setPreviewUrl('');
    }
  }

  if (!session) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 border rounded">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-xl font-bold">Ingreso Administrador</h1>
          <Link href="/" className="text-sm text-blue-600 underline">
            Volver al Buscador
          </Link>
        </div>
        <form onSubmit={iniciarSesion} className="space-y-4">
          <input
            type="email"
            placeholder="Correo electrónico"
            className="border p-2 w-full rounded"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            className="border p-2 w-full rounded"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="bg-black text-white w-full py-2 rounded">
            Entrar
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Cargar Nuevo Cuidador</h1>
        <div className="flex gap-4 items-center">
          <Link href="/" className="text-sm text-blue-600 underline">
            Ver Buscador
          </Link>
          <button
            onClick={() => supabase.auth.signOut().then(() => setSession(null))}
            className="text-sm text-red-600 underline"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      <form onSubmit={guardarCuidador} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Apellido</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.apellido}
              onChange={(e) => setForm({ ...form, apellido: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">DNI</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.dni}
              onChange={(e) => setForm({ ...form, dni: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Profesión / Especialidad</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.profesion}
              onChange={(e) => setForm({ ...form, profesion: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Calle</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.calle}
              onChange={(e) => setForm({ ...form, calle: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Número</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.numero}
              onChange={(e) => setForm({ ...form, numero: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Barrio</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.barrio}
              onChange={(e) => setForm({ ...form, barrio: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Localidad</label>
            <input
              type="text"
              className="border p-3 w-full rounded"
              value={form.localidad}
              onChange={(e) => setForm({ ...form, localidad: e.target.value })}
              required
            />
          </div>
        </div>

        {tieneCamara && (
          <div className="border p-4 rounded bg-gray-50">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Foto del Cuidador (Cámara)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={manejarFoto}
              className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-700"
            />
            {previewUrl && (
              <div className="mt-3 flex items-center gap-4">
                <img src={previewUrl} alt="Vista previa" className="w-20 h-20 object-cover rounded-full border" />
                <button
                  type="button"
                  onClick={() => {
                    setFotoFile(null);
Usa el código con precaución.
setPreviewUrl('');
}}
className="text-xs text-red-600 underline"
>
Quitar foto


)}

)}
Guardar Cuidador


{mensaje && {mensaje}}

);
}

---

### 2. Código completo para `app/page.js`
Abrí **`app/page.js`**, seleccioná todo (**Ctrl + A**), borralo (**Supr**) y pegá este bloque completo (con los corchetes `[]` y las iniciales `charAt(0)` corregidas):

```jsx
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
    const url = new URL('/maps', 'https://maps.google.com');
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

      {/* Resultados con foto y mapa incrustado */}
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
                    <img
                      src={c.foto_url}
                      alt={`${c.nombre} ${c.apellido}`}
                      className="w-20 h-20 rounded-full object-cover border shrink-0"
                    />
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
    </main>
  );
}