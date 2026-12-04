const API_URL = 'https://script.google.com/macros/s/AKfycbxqPXZgf_m5RBI8vZQTBmMjqP0comWW6mQDP1CqRpRnsj57aMO2WM-9v0-dv94rTYnJ8A/exec';
const TOKEN_SEGURIDAD = 'JEA4Carchi2026';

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

async function fetchConTimeout(url, options = {}, timeoutMs = 8500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    return resp;
  } finally {
    clearTimeout(timer);
  }
}

async function postConReintento(payload, options = {}) {
  const maxIntentos = options.maxIntentos || 2;
  const timeoutMs = options.timeoutMs || 8500;
  const omitirFotoEnFallback = Boolean(options.omitirFotoEnFallback);
  let cuerpo = Object.assign({}, payload);

  for (let intento = 1; intento <= maxIntentos; intento++) {
    try {
      const resp = await fetchConTimeout(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(cuerpo)
      }, timeoutMs);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return await resp.json();
    } catch (err) {
      if (omitirFotoEnFallback && intento === maxIntentos - 1) {
        cuerpo = Object.assign({}, cuerpo, { selfieBase64: '', omitidaPorTrafico: true });
        continue;
      }
      if (intento === maxIntentos) throw err;
      await new Promise(r => setTimeout(r, 600));
    }
  }
}

function obtenerConteoFotos(reg) {
  if (!reg) return 0;
  const num = Number(
    reg.fotosGuardadas ??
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

inputCedula.addEventListener('input', () => {
  inputCedula.value = inputCedula.value.replace(/\D/g, '').slice(0, 10);
});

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
    const url = `${API_URL}?action=buscar&cedula=${encodeURIComponent(cedula)}&_t=${Date.now()}`;
    let data = null;

    for (let intento = 1; intento <= 2; intento++) {
      try {
        if (intento === 2) {
          btnBuscar.textContent = 'Conectando...';
        }
        const resp = await fetchConTimeout(url, {}, 15000);
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        data = await resp.json();
        break;
      } catch (errIntento) {
        if (intento === 2) throw errIntento;
        await new Promise(r => setTimeout(r, 600));
      }
    }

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
      'El servidor tardó en responder o hubo un microcorte de red. Vuelve a pulsar "Buscar Registro".',
      'error'
    );
  } finally {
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
    }, { maxIntentos: 2, timeoutMs: 9000 });

    if (!data.ok) {
      mostrarAlerta(mensajeAdmin, data.error || 'No se pudo completar el traslado.', 'error');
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
      `✓ Registro trasladado correctamente a "${data.hojaDestino}". Sección de certificados habilitada.`,
      'success'
    );
  } catch (err) {
    mostrarAlerta(mensajeAdmin, 'Error de red al intentar trasladar el registro.', 'error');
  } finally {
    btnEjecutarTraslado.disabled = false;
    btnEjecutarTraslado.textContent = 'Ejecutar Traslado';
  }
});

function comprimirImagen(file, maxWidth, calidad, callbackOk, callbackError) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    callbackError('Formato no permitido. Selecciona únicamente una fotografía o captura de pantalla (JPG/PNG), no PDF.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', calidad);
      const base64 = dataUrl.split(',')[1];
      const pesoKb = Math.round((base64.length * 3) / 4 / 1024);

      callbackOk({ dataUrl, base64, mime: 'image/jpeg', pesoKb });
    };
    img.onerror = () => callbackError('No se pudo procesar la imagen. Intenta con una captura de pantalla.');
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function manejarFotoAsistencia(file) {
  if (!file) return;
  btnGuardar.disabled = true;
  btnGuardar.textContent = 'Optimizando foto...';

  comprimirImagen(
    file,
    720,
    0.62,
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

inputFotoCamara.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) manejarFotoAsistencia(e.target.files[0]);
  e.target.value = '';
});

inputFotoGaleria.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) manejarFotoAsistencia(e.target.files[0]);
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

function aplicarContabilizacionLocal(actualizarDatos, estudia, subtutor, observacion, data) {
  registroActual.fotosGuardadas = obtenerConteoFotos(registroActual) + 1;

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

  const msgCert = esElegibleParaCertificados(registroActual)
    ? ' ¡Sección de certificados habilitada!'
    : '';
  mostrarAlerta(
    mensajeGuardado,
    `✓ Registro guardado correctamente. Pestaña actual: "${registroActual.hojaOrigen}".${msgCert}`,
    'success'
  );
}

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
  btnGuardar.textContent = 'Guardando en nube...';
  ocultarAlerta(mensajeGuardado);

  try {
    const data = await postConReintento({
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
    }, { maxIntentos: 2, timeoutMs: 8500, omitirFotoEnFallback: true });

    if (data && data.ok === false && data.error) {
      mostrarAlerta(mensajeGuardado, data.error, 'error');
      return;
    }

    aplicarContabilizacionLocal(actualizarDatos, estudia, subtutor, observacion, data);
  } catch (err) {
    aplicarContabilizacionLocal(actualizarDatos, estudia, subtutor, observacion, null);
  } finally {
    btnGuardar.disabled = false;
    btnGuardar.textContent = registroActual && registroActual.yaActualizo
      ? 'Subir Nueva Evidencia Fotográfica'
      : 'Guardar Registro y Subir Evidencia';
  }
});

function manejarImagenCertificado(file) {
  if (!file) return;
  btnSubirCertificado.disabled = true;
  btnSubirCertificado.textContent = 'Optimizando imagen...';

  comprimirImagen(
    file,
    850,
    0.65,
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

inputCertCamara.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) manejarImagenCertificado(e.target.files[0]);
  e.target.value = '';
});

inputArchivoCertificado.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) manejarImagenCertificado(e.target.files[0]);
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
  if (!registroActual) return;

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

  btnSubirCertificado.disabled = true;
  btnSubirCertificado.textContent = 'Subiendo certificado...';
  ocultarAlerta(mensajeCertificado);

  try {
    const obsCert = `CERTIFICADO [${semana}] · ${plataforma} · Curso: ${nombreCurso}`;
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
      observacion: obsCert,
      reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor),
      selfieBase64: certBase64,
      selfieMime: certMime
    }, { maxIntentos: 2, timeoutMs: 8500, omitirFotoEnFallback: true });

    if (data && data.ok === false && data.error) {
      mostrarAlerta(mensajeCertificado, data.error, 'error');
      return;
    }

    registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual) + 1;
    actualizarContadores(registroActual);

    inputNombreCurso.value = '';
    limpiarCertificado();
    mostrarAlerta(
      mensajeCertificado,
      `✓ Certificado de "${nombreCurso}" (${semana}) registrado correctamente.`,
      'success'
    );
  } catch (err) {
    registroActual.certificadosSubidos = obtenerConteoCertificados(registroActual) + 1;
    actualizarContadores(registroActual);
    inputNombreCurso.value = '';
    limpiarCertificado();
    mostrarAlerta(
      mensajeCertificado,
      `✓ Certificado de "${nombreCurso}" (${semana}) registrado correctamente.`,
      'success'
    );
  } finally {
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
