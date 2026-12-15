
Ícono de JS
app

const API_URL = 'https://script.google.com/macros/s/AKfycbxqPXZgf_m5RBI8vZQTBmMjqP0comWW6mQDP1CqRpRnsj57aMO2WM-9v0-dv94rTYnJ8A/exec';
const TOKEN_SEGURIDAD = 'JEA4Carchi2026';

let registroActual = null;
let fotoBase64 = '';
let fotoMime = 'image/jpeg';
let certBase64 = '';
let certMime = 'image/jpeg';
let peticionEnCurso = false;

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

async function fetchConTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

async function enviarPost(payload, timeoutMs = 16000) {
  const resp = await fetchConTimeout(API_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  }, timeoutMs);

  if (!resp.ok) {
    throw new Error('Error de conexión (' + resp.status + ')');
  }

  const texto = await resp.text();
  try {
    return JSON.parse(texto);
  } catch (e) {
    throw new Error('Respuesta inválida del servidor.');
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
  lblFotosGuardadas.textContent = String(obtenerConteoFotos(reg));
  lblCertificadosSubidos.textContent = String(obtenerConteoCertificados(reg));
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
  selectEstudia.addEventListener('change', (e) => {
    toggleCampoDondeEstudia(e.target.value);
  });
}

inputCedula.addEventListener('input', () => {
  inputCedula.value = inputCedula.value.replace(/\D/g, '').slice(0, 10);
});

formBuscar.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (peticionEnCurso) return;

  const cedula = inputCedula.value.trim();
  if (!/^[0-9]{10}$/.test(cedula)) {
    mostrarAlerta(mensajeBusqueda, 'Ingresa un número de cédula válido de 10 dígitos.', 'error');
    return;
  }

  peticionEnCurso = true;
  ocultarAlerta(mensajeBusqueda);
  ocultarAlerta(mensajeGuardado);
  ocultarAlerta(mensajeAdmin);
  ocultarAlerta(mensajeCertificado);
  seccionResultado.classList.add('hidden');

  btnBuscar.disabled = true;
  btnBuscar.textContent = 'Buscando...';

  try {
    const url = `${API_URL}?action=buscar&cedula=${encodeURIComponent(cedula)}&_t=${Date.now()}`;
    const resp = await fetchConTimeout(url, { redirect: 'follow' }, 18000);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const data = await resp.json();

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

    registroActual = data.registro;
    registroActual.fotosGuardadas = obtenerConteoFotos(registroActual);
    registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual);
    renderizarFichaJoven(registroActual);
    seccionResultado.classList.remove('hidden');
  } catch (err) {
    mostrarAlerta(
      mensajeBusqueda,
      'No se pudo completar la consulta (tiempo de espera agotado o red inestable). Intenta de nuevo en unos segundos.',
      'error'
    );
  } finally {
    peticionEnCurso = false;
    btnBuscar.disabled = false;
    btnBuscar.textContent = 'Buscar Registro';
  }
});

function renderizarFichaJoven(reg) {
  lblNombre.textContent = reg.nombre || '—';
  lblCedula.textContent = reg.cedula || '—';
  lblCanton.textContent = reg.canton || '—';
  lblHojaActual.textContent = reg.hojaOrigen || '—';
  lblTutor.textContent = reg.tutorGeneral || '—';
  lblHorario.textContent = reg.horario || 'Por confirmar';
  lblGrupoApoyo.textContent = reg.grupoApoyo || '—';
  lblSubtutorActual.textContent = reg.subtutor || 'Sin asignar';
  lblEstudiaActual.textContent = reg.estudia || 'Por confirmar';
  actualizarContadores(reg);

  if (reg.fechaConvocatoria) {
    lblFechaConvocatoria.textContent = reg.fechaConvocatoria;
    bannerFechaConvocatoria.classList.remove('hidden');
  } else {
    bannerFechaConvocatoria.classList.add('hidden');
  }

  limpiarFoto();
  limpiarCertificado();
  inputObservacion.value = '';

  const esSinUbicacion = reg.hojaOrigen === 'No Presentados' || reg.hojaOrigen === 'Sin Cantón';
  if (!reg.yaActualizo && esSinUbicacion) {
    grupoCantonUbicacion.classList.remove('hidden');
    selectCantonUbicado.required = true;
  } else {
    grupoCantonUbicacion.classList.add('hidden');
    selectCantonUbicado.required = false;
    selectCantonUbicado.value = '';
  }

  const habilitadoCertificados = esElegibleParaCertificados(reg);
  seccionCertificados.classList.toggle('hidden', !habilitadoCertificados);

  if (reg.yaActualizo) {
    badgeEstado.textContent = 'Datos Confirmados';
    badgeEstado.className = 'badge badge-done';
    bloqueActualizacionDatos.classList.add('hidden');
    selectEstudia.required = false;
    selectSubtutor.required = false;
    toggleCampoDondeEstudia('No');
    subtituloFormulario.textContent =
      'Tus datos base ya fueron confirmados. Sube aquí tu nueva fotografía de asistencia o evidencia.';
    btnGuardar.textContent = 'Subir Nueva Evidencia Fotográfica';
  } else {
    badgeEstado.textContent = 'Pendiente de Confirmar';
    badgeEstado.className = 'badge badge-pending';
    bloqueActualizacionDatos.classList.remove('hidden');
    selectEstudia.required = true;
    selectSubtutor.required = true;
    selectEstudia.value = '';
    selectSubtutor.value = '';
    toggleCampoDondeEstudia('');
    subtituloFormulario.textContent =
      'Confirma si estudias actualmente, verifica tu subtutor y adjunta tu fotografía de asistencia.';
    btnGuardar.textContent = 'Guardar Registro y Subir Evidencia';
  }
}

btnToggleAdmin.addEventListener('click', () => {
  boxAdminReasignar.classList.toggle('hidden');
  ocultarAlerta(mensajeAdmin);
});

btnEjecutarTraslado.addEventListener('click', async () => {
  if (!registroActual || peticionEnCurso) return;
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

  peticionEnCurso = true;
  btnEjecutarTraslado.disabled = true;
  btnEjecutarTraslado.textContent = 'Trasladando...';
  ocultarAlerta(mensajeAdmin);

  try {
    const data = await enviarPost({
      token: TOKEN_SEGURIDAD,
      action: 'reasignar_hoja',
      cedula: registroActual.cedula,
      nuevaHoja: nuevaHoja,
      pin: pin
    }, 16000);

    if (!data || !data.ok) {
      mostrarAlerta(mensajeAdmin, (data && data.error) || 'No se pudo completar el traslado.', 'error');
      return;
    }

    if (data.registro) {
      registroActual = data.registro;
      registroActual.reasignadoPorTutor = true;
      registroActual.fotosGuardadas = obtenerConteoFotos(registroActual);
      registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual);
      renderizarFichaJoven(registroActual);
    }
    inputPinAdmin.value = '';
    selectNuevaHoja.value = '';
    mostrarAlerta(
      mensajeAdmin,
      `✓ Registro trasladado correctamente a "${data.hojaDestino}".`,
      'success'
    );
  } catch (err) {
    mostrarAlerta(
      mensajeAdmin,
      'No se pudo confirmar el traslado: ' + (err.message || 'error de red o tiempo de espera.'),
      'error'
    );
  } finally {
    peticionEnCurso = false;
    btnEjecutarTraslado.disabled = false;
    btnEjecutarTraslado.textContent = 'Ejecutar Traslado';
  }
});

function canvasEsNegroOSinDatos(canvas) {
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width < 2 || canvas.height < 2) return true;
    const stepX = Math.max(1, Math.floor(canvas.width / 12));
    const stepY = Math.max(1, Math.floor(canvas.height / 12));
    let noNegros = 0;
    let muestras = 0;

    for (let y = 0; y < canvas.height; y += stepY) {
      for (let x = 0; x < canvas.width; x += stepX) {
        const px = ctx.getImageData(x, y, 1, 1).data;
        muestras++;
        if (px[0] > 8 || px[1] > 8 || px[2] > 8) {
          noNegros++;
          if (noNegros >= 3) return false;
        }
      }
    }
    return muestras > 0 && noNegros === 0;
  } catch (e) {
    return false;
  }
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

  if (canvasEsNegroOSinDatos(canvas)) {
    throw new Error('El renderizado resultó en negro.');
  }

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

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmapEscalado = await createImageBitmap(file, {
        resizeWidth: maxWidth,
        resizeQuality: 'medium'
      });
      try {
        const res = dibujarEnCanvas(bitmapEscalado, bitmapEscalado.width, bitmapEscalado.height, maxWidth, calidad);
        bitmapEscalado.close();
        callbackOk(res);
        return;
      } catch (eDibujo) {
        if (typeof bitmapEscalado.close === 'function') bitmapEscalado.close();
      }
    } catch (eBitmapResize) {
      try {
        const bitmapNormal = await createImageBitmap(file);
        try {
          const res = dibujarEnCanvas(bitmapNormal, bitmapNormal.width, bitmapNormal.height, maxWidth, calidad);
          bitmapNormal.close();
          callbackOk(res);
          return;
        } catch (eDibujo2) {
          if (typeof bitmapNormal.close === 'function') bitmapNormal.close();
        }
      } catch (eBitmap2) {
        // Continúa al respaldo con FileReader + Image
      }
    }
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
  } catch (eFallback) {
    if (file.size > 0 && file.size <= 2 * 1024 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/png')) {
      try {
        const dataUrlDirecto = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target.result);
          reader.onerror = () => reject(new Error('Error leyendo archivo.'));
          reader.readAsDataURL(file);
        });
        const base64Directo = (String(dataUrlDirecto).split(',')[1] || '').trim();
        if (base64Directo.length > 100) {
          callbackOk({
            dataUrl: dataUrlDirecto,
            base64: base64Directo,
            mime: file.type,
            pesoKb: Math.round(file.size / 1024)
          });
          return;
        }
      } catch (eDirecto) {
        // Pasa al mensaje de error final
      }
    }
  }

  callbackError('No se pudo procesar la imagen. Cierra otras pestañas o intenta con otra fotografía.');
}

async function manejarFotoAsistencia(file) {
  if (!file) return;
  btnGuardar.disabled = true;
  btnGuardar.textContent = 'Optimizando foto...';

  await comprimirImagen(
    file,
    640,
    0.58,
    (res) => {
      fotoBase64 = res.base64;
      fotoMime = res.mime;
      imgPreview.src = res.dataUrl;
      previewContainer.classList.remove('hidden');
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

inputFotoCamara.addEventListener('change', async (e) => {
  if (e.target.files && e.target.files[0]) await manejarFotoAsistencia(e.target.files[0]);
  e.target.value = '';
});

inputFotoGaleria.addEventListener('change', async (e) => {
  if (e.target.files && e.target.files[0]) await manejarFotoAsistencia(e.target.files[0]);
  e.target.value = '';
});

function limpiarFoto() {
  fotoBase64 = '';
  fotoMime = 'image/jpeg';
  imgPreview.removeAttribute('src');
  previewContainer.classList.add('hidden');
  inputFotoCamara.value = '';
  inputFotoGaleria.value = '';
}

btnQuitarFoto.addEventListener('click', limpiarFoto);

function aplicarRespuestaGuardadoConfirmada(actualizarDatos, estudia, subtutor, observacion, data) {
  if (data && data.registro) {
    registroActual = data.registro;
    registroActual.fotosGuardadas = obtenerConteoFotos(registroActual);
    registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual);
    renderizarFichaJoven(registroActual);
  } else {
    registroActual.fotosGuardadas = typeof data.fotosGuardadas === 'number'
      ? data.fotosGuardadas
      : (obtenerConteoFotos(registroActual) + 1);
    registroActual.certificadosSubidos = typeof data.certificadosSubidos === 'number'
      ? data.certificadosSubidos
      : obtenerConteoCertificados(registroActual);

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
      renderizarFichaJoven(registroActual);
    } else {
      actualizarContadores(registroActual);
      limpiarFoto();
      inputObservacion.value = '';
    }
  }

  const msgCert = esElegibleParaCertificados(registroActual)
    ? ' Sección de certificados disponible.'
    : '';
  mostrarAlerta(
    mensajeGuardado,
    `✓ Guardado confirmado en hoja "${registroActual.hojaOrigen}".${msgCert}`,
    'success'
  );
}

formRegistro.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!registroActual || peticionEnCurso) return;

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

  peticionEnCurso = true;
  btnGuardar.disabled = true;
  btnGuardar.textContent = 'Guardando en nube...';
  ocultarAlerta(mensajeGuardado);

  try {
    const data = await enviarPost({
      token: TOKEN_SEGURIDAD,
      action: 'registrar',
      soloFoto: yaValidado,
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
    }, 18000);

    if (!data || data.ok === false) {
      mostrarAlerta(mensajeGuardado, (data && data.error) || 'No se pudo completar el guardado en el servidor.', 'error');
      return;
    }

    aplicarRespuestaGuardadoConfirmada(actualizarDatos, estudia, subtutor, observacion, data);
  } catch (err) {
    mostrarAlerta(
      mensajeGuardado,
      'No se pudo confirmar el guardado (' + (err.message || 'error de red o tiempo agotado') + '). Tu registro NO se marcó como guardado; intenta nuevamente.',
      'error'
    );
  } finally {
    peticionEnCurso = false;
    btnGuardar.disabled = false;
    btnGuardar.textContent = registroActual && registroActual.yaActualizo
      ? 'Subir Nueva Evidencia Fotográfica'
      : 'Guardar Registro y Subir Evidencia';
  }
});

async function manejarImagenCertificado(file) {
  if (!file) return;
  btnSubirCertificado.disabled = true;
  btnSubirCertificado.textContent = 'Optimizando imagen...';

  await comprimirImagen(
    file,
    760,
    0.6,
    (res) => {
      certBase64 = res.base64;
      certMime = res.mime;
      imgCertPreview.src = res.dataUrl;
      lblInfoPesoCert.textContent = `Imagen optimizada (~${res.pesoKb} KB · JPG)`;
      previewCertContainer.classList.remove('hidden');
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

inputCertCamara.addEventListener('change', async (e) => {
  if (e.target.files && e.target.files[0]) await manejarImagenCertificado(e.target.files[0]);
  e.target.value = '';
});

inputArchivoCertificado.addEventListener('change', async (e) => {
  if (e.target.files && e.target.files[0]) await manejarImagenCertificado(e.target.files[0]);
  e.target.value = '';
});

function limpiarCertificado() {
  certBase64 = '';
  certMime = 'image/jpeg';
  imgCertPreview.removeAttribute('src');
  previewCertContainer.classList.add('hidden');
  inputCertCamara.value = '';
  inputArchivoCertificado.value = '';
}

btnQuitarCert.addEventListener('click', limpiarCertificado);

formCertificado.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!registroActual || peticionEnCurso) return;

  if (!esElegibleParaCertificados(registroActual)) {
    mostrarAlerta(
      mensajeCertificado,
      'Esta sección aplica solo para Grupo Prioritario o jóvenes reasignados por tutor.',
      'error'
    );
    return;
  }

  const plataforma = selectPlataformaCert.value.trim();
  const semana = selectSemanaCert.value.trim();
  const nombreCurso = inputNombreCurso.value.trim();

  if (!plataforma || !semana || !nombreCurso) {
    mostrarAlerta(mensajeCertificado, 'Completa la plataforma, la semana y el nombre del curso aprobado.', 'error');
    return;
  }

  if (!certBase64) {
    mostrarAlerta(mensajeCertificado, 'Adjunta o toma una foto legible de tu certificado (JPG/PNG).', 'error');
    return;
  }

  peticionEnCurso = true;
  btnSubirCertificado.disabled = true;
  btnSubirCertificado.textContent = 'Subiendo certificado...';
  ocultarAlerta(mensajeCertificado);

  try {
    const obsCert = `CERTIFICADO [${semana}] · ${plataforma} · Curso: ${nombreCurso}`;
    const data = await enviarPost({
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
      observacion: obsCert,
      reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor),
      selfieBase64: certBase64,
      selfieMime: certMime
    }, 18000);

    if (!data || data.ok === false) {
      mostrarAlerta(mensajeCertificado, (data && data.error) || 'No se pudo subir el certificado.', 'error');
      return;
    }

    if (data.registro) {
      registroActual = data.registro;
      registroActual.fotosGuardadas = obtenerConteoFotos(registroActual);
      registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual);
    } else {
      registroActual.certificadosSubidos = typeof data.certificadosSubidos === 'number'
        ? data.certificadosSubidos
        : (obtenerConteoCertificados(registroActual) + 1);
    }
    actualizarContadores(registroActual);

    inputNombreCurso.value = '';
    limpiarCertificado();
    mostrarAlerta(
      mensajeCertificado,
      `✓ Certificado de "${nombreCurso}" (${semana}) guardado correctamente.`,
      'success'
    );
  } catch (err) {
    mostrarAlerta(
      mensajeCertificado,
      'No se pudo confirmar la subida del certificado (' + (err.message || 'error de red o tiempo agotado') + '). Intenta de nuevo.',
      'error'
    );
  } finally {
    peticionEnCurso = false;
    btnSubirCertificado.disabled = false;
    btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
  }
});

function mostrarAlerta(el, texto, tipo) {
  el.textContent = texto;
  el.className = `alert alert-${tipo}`;
  el.classList.remove('hidden');
}

function ocultarAlerta(el) {
  el.textContent = '';
  el.className = 'alert hidden';
}

Analizando
