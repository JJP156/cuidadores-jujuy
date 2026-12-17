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
    direccion: ''
  });
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });
  }, []);

  async function iniciarSesion(e) {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert('Error de acceso: ' + error.message);
    else setSession(data.session);
  }

  async function guardarCuidador(e) {
    e.preventDefault();
    setMensaje('Geocodificando dirección y guardando...');

    let lat = null, lon = null;
    try {
      const res = await fetch(
        `https://openstreetmap.org{encodeURIComponent(form.direccion)}`
      );
      const geo = await res.json();
      if (geo && geo[0]) {
        lat = parseFloat(geo[0].lat);
        lon = parseFloat(geo[0].lon);
      }
    } catch (err) {
      console.error('No se pudo geolocalizar, se guardará solo texto.');
    }

    const { error } = await supabase.from('cuidadores').insert([
      { ...form, latitud: lat, longitud: lon }
    ]);

    if (error) {
      setMensaje('Error al guardar: ' + error.message);
    } else {
      setMensaje('✅ Cuidador registrado correctamente.');
      setForm({ nombre: '', apellido: '', dni: '', profesion: '', direccion: '' });
    }
  }

  if (!session) {
    return (
      <div className="max-w-md mx-auto mt-20 p-6 border rounded">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-xl font-bold">Ingreso Administrador</h1>
          <Link href="/" className="text-sm text-blue-600 underline">
            Volver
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
        <input
          type="text"
          placeholder="Nombre"
          className="border p-3 w-full rounded"
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          required
        />
        <input
          type="text"
          placeholder="Apellido"
          className="border p-3 w-full rounded"
          value={form.apellido}
          onChange={(e) => setForm({ ...form, apellido: e.target.value })}
          required
        />
        <input
          type="text"
          placeholder="DNI (ej: 35.123.456)"
          className="border p-3 w-full rounded"
          value={form.dni}
          onChange={(e) => setForm({ ...form, dni: e.target.value })}
          required
        />
        <input
          type="text"
          placeholder="Profesión / Especialidad"
          className="border p-3 w-full rounded"
          value={form.profesion}
          onChange={(e) => setForm({ ...form, profesion: e.target.value })}
          required
        />
        <input
          type="text"
          placeholder="Dirección completa (Calle, Número, Barrio, Ciudad)"
          className="border p-3 w-full rounded"
          value={form.direccion}
          onChange={(e) => setForm({ ...form, direccion: e.target.value })}
          required
        />
        <button type="submit" className="bg-green-600 text-white w-full py-3 rounded font-semibold">
          Guardar Cuidador
        </button>
      </form>
      {mensaje && <p className="mt-4 font-medium text-center">{mensaje}</p>}
    </div>
  );
}
