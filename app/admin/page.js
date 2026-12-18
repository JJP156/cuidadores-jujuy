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
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });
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

        <div className="border p-4 rounded bg-gray-50">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Foto del Cuidador (Cámara o Galería)
          </label>
          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={manejarFoto}
            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-700"
          />
          {previewUrl && (
            <div className="mt-3 flex items-center gap-4">
              <img
                src={previewUrl}
                alt="Vista previa"
                className="w-20 h-20 object-cover rounded-full border"
              />
              <button
                type="button"
                onClick={() => {
                  setFotoFile(null);
                  setPreviewUrl('');
                }}
                className="text-xs text-red-600 underline"
              >
                Quitar foto
              </button>
            </div>
          )}
        </div>

                <button type="submit" className="bg-green-600 text-white w-full py-3 rounded font-semibold">
          Guardar Cuidador
        </button>
      </form>
      {mensaje && <p className="mt-4 font-medium text-center">{mensaje}</p>}
    </div>
  );
}

