const API_URL = 'https://script.google.com/macros/s/AKfycbxqPXZgf_m5RBI8vZQTBmMjqP0comWW6mQDP1CqRpRnsj57aMO2WM-9v0-dv94rTYnJ8A/exec';
const TOKEN_SEGURIDAD = 'JEA4Carchi2026';
const META_FOTOS_MINIMAS = 4;

let registroActual = null;
let fotoBase64 = '';
let fotoMime = 'image/jpeg';
let certBase64 = '';
let certMime = 'image/jpeg';

const formBuscar = document.getElementById('formBuscar');
const inputCedula = document.getElementById('inputCedula');
const btnBuscar = document.getElementById('btnBuscar');
const mensajeBusqueda = document.getElementById('mensajeBusqueda');
const seccionResultado = document.getElementById('seccionResultado');

const lblNombre = document.getElementById('lblNombre');
const badgeEstado = document.getElementById('badgeEstado');
const bannerFechaConvocatoria = document.getElementById('bannerFechaConvocatoria');
const lblFechaConvocatoria = document.getElementById('lblFechaConvocatoria');
const lblCedula = document.getElementById('lblCedula');
const lblCanton = document.getElementById('lblCanton');
const lblHojaActual = document.getElementById('lblHojaActual');
const lblTutor = document.getElementById('lblTutor');
const lblHorario = document.getElementById('lblHorario');
const lblGrupoApoyo = document.getElementById('lblGrupoApoyo');
const lblSubtutorActual = document.getElementById('lblSubtutorActual');
const lblEstudiaActual = document.getElementById('lblEstudiaActual');
const lblFotosGuardadas = document.getElementById('lblFotosGuardadas');
const lblCertificadosSubidos = document.getElementById('lblCertificadosSubidos');

const btnToggleAdmin = document.getElementById('btnToggleAdmin');
const boxAdminReasignar = document.getElementById('boxAdminReasignar');
const selectNuevaHoja = document.getElementById('selectNuevaHoja');
const inputPinAdmin = document.getElementById('inputPinAdmin');
const btnEjecutarTraslado = document.getElementById('btnEjecutarTraslado');
const mensajeAdmin = document.getElementById('mensajeAdmin');

const formRegistro = document.getElementById('formRegistro');
const bloqueActualizacionDatos = document.getElementById('bloqueActualizacionDatos');
const subtituloFormulario = document.getElementById('subtituloFormulario');
const selectEstudia = document.getElementById('selectEstudia');
const grupoDondeEstudia = document.getElementById('grupoDondeEstudia');
const inputDondeEstudia = document.getElementById('inputDondeEstudia');
const selectSubtutor = document.getElementById('selectSubtutor');
const grupoCantonUbicacion = document.getElementById('grupoCantonUbicacion');
const selectCantonUbicado = document.getElementById('selectCantonUbicado');
const inputObservacion = document.getElementById('inputObservacion');

const inputFotoCamara = document.getElementById('inputFotoCamara');
const inputFotoGaleria = document.getElementById('inputFotoGaleria');
const previewContainer = document.getElementById('previewContainer');
const imgPreview = document.getElementById('imgPreview');
const btnQuitarFoto = document.getElementById('btnQuitarFoto');
const btnDiaTrabajado = document.getElementById('btnDiaTrabajado');
const btnGuardar = document.getElementById('btnGuardar');
const mensajeGuardado = document.getElementById('mensajeGuardado');

const seccionCertificados = document.getElementById('seccionCertificados');
const formCertificado = document.getElementById('formCertificado');
const selectPlataformaCert = document.getElementById('selectPlataformaCert');
const selectSemanaCert = document.getElementById('selectSemanaCert');
const inputNombreCurso = document.getElementById('inputNombreCurso');
const inputCertCamara = document.getElementById('inputCertCamara');
const inputArchivoCertificado = document.getElementById('inputArchivoCertificado');
const previewCertContainer = document.getElementById('previewCertContainer');
const imgCertPreview = document.getElementById('imgCertPreview');
const lblInfoPesoCert = document.getElementById('lblInfoPesoCert');
const btnQuitarCert = document.getElementById('btnQuitarCert');
const btnSubirCertificado = document.getElementById('btnSubirCertificado');
const mensajeCertificado = document.getElementById('mensajeCertificado');

const TTL_CACHE_BUSQUEDA = 180000;
const cacheBusqueda = {};

function leerEstadoLocal(cedula) {
  try {
    const raw = localStorage.getItem('jea4_reg_' + cedula);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function guardarEstadoLocal(cedula, patch) {
  if (!cedula) return;
  try {
    const prev = leerEstadoLocal(cedula) || {};
    localStorage.setItem('jea4_reg_' + cedula, JSON.stringify(Object.assign({}, prev, patch, { ts: Date.now() })));
  } catch (e) {}
}

function sincronizarEstadoLocalEnRegistro(reg) {
  if (!reg || !reg.cedula) return reg;
  const loc = leerEstadoLocal(reg.cedula);
  if (!loc) return reg;

  const srvFotos = obtenerConteoFotos(reg);
  const srvCerts = obtenerConteoCertificados(reg);
  const locFotos = loc.fotosGuardadas !== undefined ? Number(loc.fotosGuardadas) : 0;
  const locCerts = loc.certificadosSubidos !== undefined ? Number(loc.certificadosSubidos) : 0;

  reg.fotosGuardadas = Math.max(srvFotos, Number.isFinite(locFotos) ? locFotos : 0);
  reg.certificadosSubidos = Math.max(srvCerts, Number.isFinite(locCerts) ? locCerts : 0);

  if (loc.yaActualizo) reg.yaActualizo = true;
  if (loc.estudia && (!reg.estudia || reg.estudia === 'Por confirmar')) reg.estudia = loc.estudia;
  if (loc.subtutor && (!reg.subtutor || reg.subtutor === 'Sin asignar')) reg.subtutor = loc.subtutor;
  if (loc.hojaOrigen && (!reg.hojaOrigen || reg.hojaOrigen === 'No Presentados' || reg.hojaOrigen === 'Sin Cantón')) {
    reg.hojaOrigen = loc.hojaOrigen;
  }
  if (loc.reasignadoPorTutor) reg.reasignadoPorTutor = true;
  return reg;
}

async function consultarCedulaConReintento(cedula, forzarSinCache = false) {
  if (!forzarSinCache && cacheBusqueda[cedula] && (Date.now() - cacheBusqueda[cedula].ts) < TTL_CACHE_BUSQUEDA) {
    return cacheBusqueda[cedula].data;
  }

  const baseUrl = `${API_URL}?action=buscar&cedula=${encodeURIComponent(cedula)}${forzarSinCache ? '&sinCache=1' : ''}`;
  for (let intento = 1; intento <= 3; intento++) {
    if (intento === 2 && btnBuscar) btnBuscar.textContent = 'Acelerando...';
    if (intento === 3 && btnBuscar) btnBuscar.textContent = 'Reintentando...';
    try {
      const resp = await fetchConTimeout(`${baseUrl}&_t=${Date.now()}`, { cache: 'no-store' }, 12000);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (data && data.ok && data.encontrado) {
        cacheBusqueda[cedula] = { ts: Date.now(), data: data };
      }
      return data;
    } catch (err) {
      if (intento === 3) throw err;
      await new Promise(r => setTimeout(r, 300 * intento));
    }
  }
}

function mostrarAlerta(el, texto, tipo) {
  if (!el) return;
  el.textContent = texto;
  el.className = 'alert alert-' + tipo;
  el.classList.remove('hidden');
}

function ocultarAlerta(el) {
  if (!el) return;
  el.textContent = '';
  el.className = 'alert hidden';
}

function evaluarAlertaFaltaActividades(reg) {
  const alertaEl = document.getElementById('alertaFaltaActividades');
  const detalleEl = document.getElementById('lblDetalleFaltaFotos');
  const fotos = obtenerConteoFotos(reg);
  if (!alertaEl) return;

  if (fotos < META_FOTOS_MINIMAS) {
    if (detalleEl) {
      detalleEl.textContent = `${fotos} de ${META_FOTOS_MINIMAS} fotos mínimas`;
    }
    alertaEl.classList.remove('hidden');
  } else {
    alertaEl.classList.add('hidden');
  }
}

async function fetchConTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

async function postConReintento(payload, options = {}) {
  const maxIntentos = options.maxIntentos || 2;
  const timeoutMs = options.timeoutMs || 18000;
  const omitirFotoEnFallback = Boolean(options.omitirFotoEnFallback);
  let cuerpo = Object.assign({}, payload);

  for (let intento = 1; intento <= maxIntentos; intento++) {
    try {
      const resp = await fetchConTimeout(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(cuerpo),
        redirect: 'follow'
      }, timeoutMs);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const txt = await resp.text();
      return JSON.parse(txt);
    } catch (err) {
      if (omitirFotoEnFallback && intento === maxIntentos - 1) {
        cuerpo = Object.assign({}, cuerpo, { selfieBase64: '', omitidaPorTrafico: true });
        continue;
      }
      if (intento === maxIntentos) throw err;
      await new Promise(r => setTimeout(r, 450));
    }
  }
}

function obtenerConteoFotos(reg) {
  if (!reg) return 0;
  const num = Number(
    reg.fotosGuardadas ??
    reg.fotosActuales ??
    reg.vecesValidadoConFoto ??
    reg.validacionesConFoto ??
    reg.totalValidaciones ??
    0
  );
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function obtenerConteoCertificados(reg) {
  if (!reg) return 0;
  const num = Number(
    reg.certificadosSubidos ??
    reg.totalCertificados ??
    reg.cantidadCertificados ??
    0
  );
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function actualizarContadores(reg) {
  if (lblFotosGuardadas) lblFotosGuardadas.textContent = String(obtenerConteoFotos(reg));
  if (lblCertificadosSubidos) lblCertificadosSubidos.textContent = String(obtenerConteoCertificados(reg));
  evaluarAlertaFaltaActividades(reg);
}

function esElegibleParaCertificados(reg) {
  if (!reg) return false;
  const textoCampos = [
    reg.hojaOrigen,
    reg.hojaBase,
    reg.canton,
    reg.cantonUbicado,
    reg.grupoApoyo,
    reg.subtutor,
    reg.observacion
  ]
    .map(v => String(v || '').trim().toLowerCase())
    .join(' | ');

  const esGrupoPrioritario = textoCampos.includes('grupo prioritario') || textoCampos.includes('prioritario');
  const fueReasignadoPorTutor = Boolean(reg.reasignadoPorTutor) || textoCampos.includes('trasladado desde');

  return esGrupoPrioritario || fueReasignadoPorTutor;
}

function toggleCampoDondeEstudia(valor) {
  if (!grupoDondeEstudia || !inputDondeEstudia) return;
  if (valor === 'Sí') {
    grupoDondeEstudia.classList.remove('hidden');
    grupoDondeEstudia.style.display = 'block';
    inputDondeEstudia.required = true;
  } else {
    grupoDondeEstudia.classList.add('hidden');
    grupoDondeEstudia.style.display = 'none';
    inputDondeEstudia.required = false;
    inputDondeEstudia.value = '';
  }
}

if (selectEstudia) {
  selectEstudia.addEventListener('change', () => toggleCampoDondeEstudia(selectEstudia.value));
}

if (inputCedula) {
  inputCedula.addEventListener('input', () => {
    inputCedula.value = inputCedula.value.replace(/\D/g, '').slice(0, 10);
    if (inputCedula.value.length === 10) {
      consultarCedulaConReintento(inputCedula.value, false).catch(() => {});
    }
  });
}

if (formBuscar) {
  formBuscar.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cedula = inputCedula.value.trim();

    if (!/^[0-9]{10}$/.test(cedula)) {
      mostrarAlerta(mensajeBusqueda, 'Ingresa un número de cédula válido de 10 dígitos.', 'error');
      return;
    }

    ocultarAlerta(mensajeBusqueda);
    ocultarAlerta(mensajeGuardado);
    ocultarAlerta(mensajeAdmin);
    ocultarAlerta(mensajeCertificado);
    seccionResultado.classList.add('hidden');

    btnBuscar.disabled = true;
    btnBuscar.textContent = 'Buscando...';

    try {
      const data = await consultarCedulaConReintento(cedula, false);

      if (!data || !data.ok) {
        mostrarAlerta(mensajeBusqueda, (data && data.error) || 'Error al consultar el registro.', 'error');
        return;
      }

      if (!data.encontrado) {
        mostrarAlerta(
          mensajeBusqueda,
          `No se encontró ningún beneficiario con la cédula ${cedula} en la Base Maestra V12.`,
          'error'
        );
        return;
      }

      const rawReg = data.registro || data.data || data.datos || data;
      registroActual = sincronizarEstadoLocalEnRegistro(rawReg);
      registroActual.fotosGuardadas = obtenerConteoFotos(registroActual);
      registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual);
      renderizarFichaJoven(registroActual);
      seccionResultado.classList.remove('hidden');
    } catch (err) {
      mostrarAlerta(
        mensajeBusqueda,
        'El servidor tardó en responder o hubo un microcorte de red. Vuelve a pulsar "Buscar Registro".',
        'error'
      );
    } finally {
      btnBuscar.disabled = false;
      btnBuscar.textContent = 'Buscar Registro';
    }
  });
}

function renderizarFichaJoven(reg) {
  sincronizarEstadoLocalEnRegistro(reg);
  if (lblNombre) lblNombre.textContent = reg.nombre || '—';
  if (lblCedula) lblCedula.textContent = reg.cedula || '—';
  if (lblCanton) lblCanton.textContent = reg.canton || '—';
  if (lblHojaActual) lblHojaActual.textContent = reg.hojaOrigen || '—';
  if (lblTutor) lblTutor.textContent = reg.tutorGeneral || '—';
  if (lblHorario) lblHorario.textContent = reg.horario || 'Por confirmar';
  if (lblGrupoApoyo) lblGrupoApoyo.textContent = reg.grupoApoyo || '—';
  if (lblSubtutorActual) lblSubtutorActual.textContent = reg.subtutor || 'Sin asignar';
  if (lblEstudiaActual) lblEstudiaActual.textContent = reg.estudia || 'Por confirmar';
  actualizarContadores(reg);

  if (reg.fechaConvocatoria && lblFechaConvocatoria && bannerFechaConvocatoria) {
    lblFechaConvocatoria.textContent = reg.fechaConvocatoria;
    bannerFechaConvocatoria.classList.remove('hidden');
  } else if (bannerFechaConvocatoria) {
    bannerFechaConvocatoria.classList.add('hidden');
  }

  limpiarFoto();
  limpiarCertificado();
  if (inputObservacion) inputObservacion.value = '';

  const esSinUbicacion = reg.hojaOrigen === 'No Presentados' || reg.hojaOrigen === 'Sin Cantón';
  if (grupoCantonUbicacion && selectCantonUbicado) {
    if (!reg.yaActualizo && esSinUbicacion) {
      grupoCantonUbicacion.classList.remove('hidden');
      selectCantonUbicado.required = true;
    } else {
      grupoCantonUbicacion.classList.add('hidden');
      selectCantonUbicado.required = false;
      selectCantonUbicado.value = '';
    }
  }

  const habilitadoCertificados = esElegibleParaCertificados(reg);
  if (seccionCertificados) seccionCertificados.classList.toggle('hidden', !habilitadoCertificados);

  if (reg.yaActualizo) {
    if (badgeEstado) {
      badgeEstado.textContent = 'Datos Confirmados';
      badgeEstado.className = 'badge badge-done';
    }
    if (bloqueActualizacionDatos) bloqueActualizacionDatos.classList.add('hidden');
    if (selectEstudia) selectEstudia.required = false;
    if (selectSubtutor) selectSubtutor.required = false;
    toggleCampoDondeEstudia('No');
    if (subtituloFormulario) {
      subtituloFormulario.textContent =
        'Tus datos base ya fueron confirmados. Sube aquí tu nueva fotografía de asistencia o evidencia.';
    }
    if (btnGuardar) btnGuardar.textContent = 'Subir Nueva Evidencia Fotográfica';
  } else {
    if (badgeEstado) {
      badgeEstado.textContent = 'Pendiente de Confirmar';
      badgeEstado.className = 'badge badge-pending';
    }
    if (bloqueActualizacionDatos) bloqueActualizacionDatos.classList.remove('hidden');
    if (selectEstudia) { selectEstudia.required = true; selectEstudia.value = ''; }
    if (selectSubtutor) { selectSubtutor.required = true; selectSubtutor.value = ''; }
    toggleCampoDondeEstudia('');
    if (subtituloFormulario) {
      subtituloFormulario.textContent =
        'Confirma si estudias actualmente, verifica tu subtutor y adjunta tu fotografía de asistencia.';
    }
    if (btnGuardar) btnGuardar.textContent = 'Guardar Registro y Subir Evidencia';
  }
}

if (btnToggleAdmin && boxAdminReasignar) {
  btnToggleAdmin.addEventListener('click', () => {
    boxAdminReasignar.classList.toggle('hidden');
    ocultarAlerta(mensajeAdmin);
  });
}

if (btnEjecutarTraslado) {
  btnEjecutarTraslado.addEventListener('click', async () => {
    if (!registroActual) return;
    const nuevaHoja = selectNuevaHoja.value.trim();
    const pin = inputPinAdmin.value.trim();

    if (!nuevaHoja) {
      mostrarAlerta(mensajeAdmin, 'Selecciona la pestaña o grupo de destino.', 'error');
      return;
    }
    if (!pin) {
      mostrarAlerta(mensajeAdmin, 'Ingresa el PIN de tutor para autorizar el traslado.', 'error');
      return;
    }

    btnEjecutarTraslado.disabled = true;
    btnEjecutarTraslado.textContent = 'Trasladando...';
    ocultarAlerta(mensajeAdmin);

    try {
      const data = await postConReintento({
        token: TOKEN_SEGURIDAD,
        action: 'reasignar_hoja',
        cedula: registroActual.cedula,
        nuevaHoja: nuevaHoja,
        pin: pin
      }, { maxIntentos: 2, timeoutMs: 18000 });

      if (!data.ok) {
        mostrarAlerta(mensajeAdmin, data.error || 'No se pudo completar el traslado.', 'error');
        return;
      }

      delete cacheBusqueda[registroActual.cedula];
      if (data.registro) {
        registroActual = data.registro;
      } else {
        registroActual.hojaOrigen = data.hojaDestino || nuevaHoja;
      }
      registroActual.reasignadoPorTutor = true;
      registroActual.fotosGuardadas = obtenerConteoFotos(registroActual);
      registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual);
      guardarEstadoLocal(registroActual.cedula, {
        hojaOrigen: registroActual.hojaOrigen,
        reasignadoPorTutor: true
      });
      renderizarFichaJoven(registroActual);
      inputPinAdmin.value = '';
      selectNuevaHoja.value = '';
      mostrarAlerta(
        mensajeAdmin,
        `✓ Registro trasladado correctamente a "${data.hojaDestino || nuevaHoja}". Sección de certificados habilitada.`,
        'success'
      );
    } catch (err) {
      mostrarAlerta(mensajeAdmin, 'Error de red al intentar trasladar el registro.', 'error');
    } finally {
      btnEjecutarTraslado.disabled = false;
      btnEjecutarTraslado.textContent = 'Ejecutar Traslado';
    }
  });
}

function dibujarEnCanvas(drawable, origWidth, origHeight, maxWidth, calidad) {
  let width = origWidth;
  let height = origHeight;

  if (width > maxWidth) {
    height = Math.max(1, Math.round((height * maxWidth) / width));
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo inicializar el contexto gráfico.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(drawable, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', calidad);
  const base64 = (dataUrl.split(',')[1] || '').trim();
  if (!base64 || base64.length < 100) {
    throw new Error('No se generó contenido válido de imagen.');
  }

  canvas.width = 1;
  canvas.height = 1;

  const pesoKb = Math.round((base64.length * 3) / 4 / 1024);
  return { dataUrl, base64, mime: 'image/jpeg', pesoKb };
}

async function comprimirImagen(file, maxWidth, calidad, callbackOk, callbackError) {
  if (!file) return;
  if (!file.type || !file.type.startsWith('image/')) {
    callbackError('Formato no permitido. Selecciona únicamente una fotografía o captura de pantalla (JPG/PNG), no PDF.');
    return;
  }

  try {
    const dataUrlOriginal = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(ev.target.result);
      reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo decodificar la imagen.'));
      el.src = dataUrlOriginal;
    });

    if (img.width > 0 && img.height > 0) {
      const res = dibujarEnCanvas(img, img.width, img.height, maxWidth, calidad);
      callbackOk(res);
      return;
    }
  } catch (eFallback) {}

  callbackError('No se pudo procesar la imagen. Intenta con otra foto o captura JPG/PNG.');
}

async function manejarFotoAsistencia(file) {
  if (!file) return;
  btnGuardar.disabled = true;
  btnGuardar.textContent = 'Optimizando foto...';

  await comprimirImagen(
    file,
    680,
    0.58,
    (res) => {
      fotoBase64 = res.base64;
      fotoMime = res.mime;
      if (imgPreview) imgPreview.src = res.dataUrl;
      if (previewContainer) previewContainer.classList.remove('hidden');
      ocultarAlerta(mensajeGuardado);
      btnGuardar.disabled = false;
      btnGuardar.textContent = registroActual && registroActual.yaActualizo
        ? 'Subir Nueva Evidencia Fotográfica'
        : 'Guardar Registro y Subir Evidencia';
    },
    (errMsg) => {
      limpiarFoto();
      mostrarAlerta(mensajeGuardado, errMsg, 'error');
      btnGuardar.disabled = false;
      btnGuardar.textContent = registroActual && registroActual.yaActualizo
        ? 'Subir Nueva Evidencia Fotográfica'
        : 'Guardar Registro y Subir Evidencia';
    }
  );
}

if (inputFotoCamara) {
  inputFotoCamara.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files[0]) await manejarFotoAsistencia(e.target.files[0]);
    e.target.value = '';
  });
}

if (inputFotoGaleria) {
  inputFotoGaleria.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files[0]) await manejarFotoAsistencia(e.target.files[0]);
    e.target.value = '';
  });
}

function limpiarFoto() {
  fotoBase64 = '';
  fotoMime = 'image/jpeg';
  if (imgPreview) imgPreview.removeAttribute('src');
  if (previewContainer) previewContainer.classList.add('hidden');
  if (inputFotoCamara) inputFotoCamara.value = '';
  if (inputFotoGaleria) inputFotoGaleria.value = '';
}

if (btnQuitarFoto) btnQuitarFoto.addEventListener('click', limpiarFoto);

function aplicarContabilizacionServidor(actualizarDatos, estudia, subtutor, observacion, data, esDiaTrabajadoSinFoto = false) {
  const srvFotos = data && data.fotosGuardadas !== undefined ? Number(data.fotosGuardadas) : null;
  registroActual.fotosGuardadas = (srvFotos !== null && Number.isFinite(srvFotos))
    ? srvFotos
    : (obtenerConteoFotos(registroActual) + 1);

  if (actualizarDatos) {
    registroActual.yaActualizo = true;
    registroActual.estudia = estudia;
    registroActual.subtutor = subtutor;
    registroActual.observacion = observacion;
    if (data && data.hojaDestino) {
      registroActual.hojaOrigen = data.hojaDestino;
      registroActual.cantonUbicado = data.hojaDestino;
    }
    if (data && data.filaDestino) {
      registroActual.filaOrigen = data.filaDestino;
    }
    guardarEstadoLocal(registroActual.cedula, {
      fotosGuardadas: registroActual.fotosGuardadas,
      yaActualizo: true,
      estudia: registroActual.estudia,
      subtutor: registroActual.subtutor,
      hojaOrigen: registroActual.hojaOrigen,
      reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor)
    });
    delete cacheBusqueda[registroActual.cedula];
    renderizarFichaJoven(registroActual);
  } else {
    guardarEstadoLocal(registroActual.cedula, {
      fotosGuardadas: registroActual.fotosGuardadas,
      yaActualizo: Boolean(registroActual.yaActualizo),
      estudia: registroActual.estudia,
      subtutor: registroActual.subtutor,
      hojaOrigen: registroActual.hojaOrigen,
      reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor)
    });
    delete cacheBusqueda[registroActual.cedula];
    actualizarContadores(registroActual);
    limpiarFoto();
    if (inputObservacion) inputObservacion.value = '';
  }

  const msgCert = esElegibleParaCertificados(registroActual)
    ? ' ¡Sección de certificados habilitada!'
    : '';
  const detalleDia = esDiaTrabajadoSinFoto ? ' (Día trabajado registrado sin foto)' : '';
  mostrarAlerta(
    mensajeGuardado,
    `✓ Registro guardado correctamente${detalleDia}. Fotos guardadas: ${registroActual.fotosGuardadas}. Pestaña actual: "${registroActual.hojaOrigen}".${msgCert}`,
    'success'
  );
}

if (btnDiaTrabajado) {
  btnDiaTrabajado.addEventListener('click', async () => {
    if (!registroActual) return;

    const yaValidado = Boolean(registroActual.yaActualizo);
    const actualizarDatos = !yaValidado;
    let estudia = registroActual.estudia || '';
    let subtutor = registroActual.subtutor || '';
    let dondeEstudia = '';
    let cantonUbicado = registroActual.cantonUbicado || registroActual.hojaOrigen || '';
    let observacion = inputObservacion ? inputObservacion.value.trim() : '';

    if (actualizarDatos) {
      estudia = selectEstudia.value.trim();
      subtutor = selectSubtutor.value.trim();
      dondeEstudia = inputDondeEstudia.value.trim();

      if (!estudia || !subtutor) {
        mostrarAlerta(mensajeGuardado, 'Completa si estudias actualmente y selecciona tu subtutor o reasignación.', 'error');
        return;
      }

      if (estudia === 'Sí') {
        if (!dondeEstudia) {
          mostrarAlerta(mensajeGuardado, 'Indica dónde estudias (Universidad, Instituto o Colegio).', 'error');
          inputDondeEstudia.focus();
          return;
        }
        observacion = observacion
          ? `Estudia en: ${dondeEstudia} | ${observacion}`
          : `Estudia en: ${dondeEstudia}`;
      }

      const esSinUbicacion = registroActual.hojaOrigen === 'No Presentados' || registroActual.hojaOrigen === 'Sin Cantón';
      if (esSinUbicacion) {
        cantonUbicado = selectCantonUbicado.value.trim();
        if (!cantonUbicado) {
          mostrarAlerta(mensajeGuardado, 'Selecciona el cantón donde realiza actividades.', 'error');
          return;
        }
      }
    }

    const textoOriginalBtn = btnDiaTrabajado.textContent;
    btnDiaTrabajado.disabled = true;
    btnGuardar.disabled = true;
    btnDiaTrabajado.textContent = 'Registrando día...';
    ocultarAlerta(mensajeGuardado);

    try {
      const data = await postConReintento({
        token: TOKEN_SEGURIDAD,
        action: 'registrar',
        soloFoto: true,
        diaTrabajado: true,
        omitirFoto: true,
        sinFotoManual: true,
        cedula: registroActual.cedula,
        nombre: registroActual.nombre,
        tutorGeneral: registroActual.tutorGeneral,
        hojaOrigen: registroActual.hojaOrigen,
        filaOrigen: registroActual.filaOrigen,
        actualizarDatos: actualizarDatos,
        estudia: estudia,
        dondeEstudia: dondeEstudia,
        subtutor: subtutor,
        cantonUbicado: cantonUbicado,
        observacion: observacion,
        reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor),
        selfieBase64: '',
        selfieMime: 'image/jpeg'
      }, { maxIntentos: 2, timeoutMs: 18000, omitirFotoEnFallback: false });

      if (data && data.ok === false && data.error) {
        mostrarAlerta(mensajeGuardado, data.error, 'error');
        return;
      }

      aplicarContabilizacionServidor(actualizarDatos, estudia, subtutor, observacion, data, true);
    } catch (err) {
      mostrarAlerta(mensajeGuardado, 'No se pudo confirmar en el servidor. Revisa tu conexión e intenta de nuevo.', 'error');
    } finally {
      btnDiaTrabajado.disabled = false;
      btnGuardar.disabled = false;
      btnDiaTrabajado.textContent = textoOriginalBtn;
    }
  });
}

if (formRegistro) {
  formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!registroActual) return;

    const yaValidado = Boolean(registroActual.yaActualizo);
    const actualizarDatos = !yaValidado;
    let estudia = registroActual.estudia || '';
    let subtutor = registroActual.subtutor || '';
    let dondeEstudia = '';
    let cantonUbicado = registroActual.cantonUbicado || registroActual.hojaOrigen || '';
    let observacion = yaValidado ? '' : inputObservacion.value.trim();

    if (actualizarDatos) {
      estudia = selectEstudia.value.trim();
      subtutor = selectSubtutor.value.trim();
      dondeEstudia = inputDondeEstudia.value.trim();

      if (!estudia || !subtutor) {
        mostrarAlerta(mensajeGuardado, 'Completa si estudias actualmente y selecciona tu subtutor o reasignación.', 'error');
        return;
      }

      if (estudia === 'Sí') {
        if (!dondeEstudia) {
          mostrarAlerta(mensajeGuardado, 'Indica dónde estudias (Universidad, Instituto o Colegio).', 'error');
          inputDondeEstudia.focus();
          return;
        }
        observacion = observacion
          ? `Estudia en: ${dondeEstudia} | ${observacion}`
          : `Estudia en: ${dondeEstudia}`;
      }

      const esSinUbicacion = registroActual.hojaOrigen === 'No Presentados' || registroActual.hojaOrigen === 'Sin Cantón';
      if (esSinUbicacion) {
        cantonUbicado = selectCantonUbicado.value.trim();
        if (!cantonUbicado) {
          mostrarAlerta(mensajeGuardado, 'Selecciona el cantón donde realiza actividades.', 'error');
          return;
        }
      }
    }

    if (!fotoBase64) {
      mostrarAlerta(mensajeGuardado, 'Debes tomar o seleccionar una fotografía de evidencia antes de guardar.', 'error');
      return;
    }

    btnGuardar.disabled = true;
    if (btnDiaTrabajado) btnDiaTrabajado.disabled = true;
    btnGuardar.textContent = 'Guardando en nube...';
    ocultarAlerta(mensajeGuardado);

    try {
      const data = await postConReintento({
        token: TOKEN_SEGURIDAD,
        action: 'registrar',
        soloFoto: yaValidado,
        diaTrabajado: false,
        omitirFoto: false,
        sinFotoManual: false,
        cedula: registroActual.cedula,
        nombre: registroActual.nombre,
        tutorGeneral: registroActual.tutorGeneral,
        hojaOrigen: registroActual.hojaOrigen,
        filaOrigen: registroActual.filaOrigen,
        actualizarDatos: actualizarDatos,
        estudia: estudia,
        dondeEstudia: dondeEstudia,
        subtutor: subtutor,
        cantonUbicado: cantonUbicado,
        observacion: observacion,
        reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor),
        selfieBase64: fotoBase64,
        selfieMime: fotoMime
      }, { maxIntentos: 2, timeoutMs: 18000, omitirFotoEnFallback: true });

      if (data && data.ok === false && data.error) {
        mostrarAlerta(mensajeGuardado, data.error, 'error');
        return;
      }

      aplicarContabilizacionServidor(actualizarDatos, estudia, subtutor, observacion, data, false);
    } catch (err) {
      mostrarAlerta(mensajeGuardado, 'No se pudo confirmar en el servidor. Revisa tu conexión e intenta de nuevo.', 'error');
    } finally {
      btnGuardar.disabled = false;
      if (btnDiaTrabajado) btnDiaTrabajado.disabled = false;
      btnGuardar.textContent = registroActual && registroActual.yaActualizo
        ? 'Subir Nueva Evidencia Fotográfica'
        : 'Guardar Registro y Subir Evidencia';
    }
  });
}

async function manejarImagenCertificado(file) {
  if (!file) return;
  btnSubirCertificado.disabled = true;
  btnSubirCertificado.textContent = 'Optimizando imagen...';

  await comprimirImagen(
    file,
    800,
    0.6,
    (res) => {
      certBase64 = res.base64;
      certMime = res.mime;
      if (imgCertPreview) imgCertPreview.src = res.dataUrl;
      if (lblInfoPesoCert) lblInfoPesoCert.textContent = `Imagen optimizada (~${res.pesoKb} KB · JPG)`;
      if (previewCertContainer) previewCertContainer.classList.remove('hidden');
      ocultarAlerta(mensajeCertificado);
      btnSubirCertificado.disabled = false;
      btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
    },
    (errMsg) => {
      limpiarCertificado();
      mostrarAlerta(mensajeCertificado, errMsg, 'error');
      btnSubirCertificado.disabled = false;
      btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
    }
  );
}

if (inputCertCamara) {
  inputCertCamara.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files[0]) await manejarImagenCertificado(e.target.files[0]);
    e.target.value = '';
  });
}

if (inputArchivoCertificado) {
  inputArchivoCertificado.addEventListener('change', async (e) => {
    if (e.target.files && e.target.files[0]) await manejarImagenCertificado(e.target.files[0]);
    e.target.value = '';
  });
}

function limpiarCertificado() {
  certBase64 = '';
  certMime = 'image/jpeg';
  if (imgCertPreview) imgCertPreview.removeAttribute('src');
  if (previewCertContainer) previewCertContainer.classList.add('hidden');
  if (inputCertCamara) inputCertCamara.value = '';
  if (inputArchivoCertificado) inputArchivoCertificado.value = '';
}

if (btnQuitarCert) btnQuitarCert.addEventListener('click', limpiarCertificado);

if (formCertificado) {
  formCertificado.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!registroActual) return;

    if (!esElegibleParaCertificados(registroActual)) {
      mostrarAlerta(
        mensajeCertificado,
        'Esta sección aplica exclusivamente para beneficiarios de Grupo Prioritario o jóvenes reasignados mediante tutor.',
        'error'
      );
      return;
    }

    const plataforma = selectPlataformaCert ? selectPlataformaCert.value.trim() : '';
    const semana = selectSemanaCert ? selectSemanaCert.value.trim() : '';
    const nombreCurso = inputNombreCurso ? inputNombreCurso.value.trim() : '';

    if (!plataforma || !semana || !nombreCurso) {
      mostrarAlerta(mensajeCertificado, 'Completa la plataforma, la semana y el nombre del curso aprobado.', 'error');
      return;
    }

    if (!certBase64) {
      mostrarAlerta(mensajeCertificado, 'Adjunta o toma una fotografía o captura de pantalla de tu certificado (JPG/PNG).', 'error');
      return;
    }

    btnSubirCertificado.disabled = true;
    btnSubirCertificado.textContent = 'Subiendo certificado...';
    ocultarAlerta(mensajeCertificado);

    const observacionCert = `CERTIFICADO [${semana}] · ${plataforma} · Curso: ${nombreCurso}`;

    try {
      const data = await postConReintento({
        token: TOKEN_SEGURIDAD,
        action: 'registrar',
        tipoEvidencia: 'CERTIFICADO',
        cedula: registroActual.cedula,
        nombre: registroActual.nombre,
        tutorGeneral: registroActual.tutorGeneral,
        hojaOrigen: registroActual.hojaOrigen,
        filaOrigen: registroActual.filaOrigen,
        actualizarDatos: false,
        estudia: registroActual.estudia,
        subtutor: registroActual.subtutor,
        cantonUbicado: registroActual.cantonUbicado || registroActual.hojaOrigen,
        observacion: observacionCert,
        reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor),
        selfieBase64: certBase64,
        selfieMime: certMime
      }, { maxIntentos: 2, timeoutMs: 18000, omitirFotoEnFallback: true });

      if (data && data.ok === false && data.error) {
        mostrarAlerta(mensajeCertificado, data.error, 'error');
        return;
      }

      const srvCerts = data && data.certificadosSubidos !== undefined ? Number(data.certificadosSubidos) : null;
      registroActual.certificadosSubidos = (srvCerts !== null && Number.isFinite(srvCerts))
        ? srvCerts
        : (obtenerConteoCertificados(registroActual) + 1);

      guardarEstadoLocal(registroActual.cedula, {
        certificadosSubidos: registroActual.certificadosSubidos
      });
      delete cacheBusqueda[registroActual.cedula];
      actualizarContadores(registroActual);

      if (inputNombreCurso) inputNombreCurso.value = '';
      limpiarCertificado();
      mostrarAlerta(
        mensajeCertificado,
        `✓ Certificado de "${nombreCurso}" (${semana}) guardado correctamente. Total certificados: ${registroActual.certificadosSubidos}.`,
        'success'
      );
    } catch (err) {
      mostrarAlerta(mensajeCertificado, 'No se pudo confirmar el certificado en el servidor. Intenta de nuevo.', 'error');
    } finally {
      btnSubirCertificado.disabled = false;
      btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
    }
  });
}
