(function () {
  var API_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxqPXZgf_m5RBI8vZQTBmMjqP0comWW6mQDP1CqRpRnsj57aMO2WM-9v0-dv94rTYnJ8A/exec';
  var TOKEN = 'JEA4Carchi2026';
  var META_FOTOS_MINIMAS = 4;

  var formBuscar = document.getElementById('formBuscar');
  var inputCedula = document.getElementById('inputCedula');
  var btnBuscar = document.getElementById('btnBuscar');
  var mensajeBusqueda = document.getElementById('mensajeBusqueda');
  var seccionResultado = document.getElementById('seccionResultado');

  var alertaFaltaActividades = document.getElementById('alertaFaltaActividades');
  var lblDetalleFaltaFotos = document.getElementById('lblDetalleFaltaFotos');

  var lblNombre = document.getElementById('lblNombre');
  var badgeEstado = document.getElementById('badgeEstado');
  var lblCedula = document.getElementById('lblCedula');
  var lblCanton = document.getElementById('lblCanton');
  var lblHojaActual = document.getElementById('lblHojaActual');
  var lblTutor = document.getElementById('lblTutor');
  var lblHorario = document.getElementById('lblHorario');
  var lblGrupoApoyo = document.getElementById('lblGrupoApoyo');
  var lblSubtutorActual = document.getElementById('lblSubtutorActual');
  var lblEstudiaActual = document.getElementById('lblEstudiaActual');
  var lblFotosGuardadas = document.getElementById('lblFotosGuardadas');
  var lblCertificadosSubidos = document.getElementById('lblCertificadosSubidos');

  var btnToggleAdmin = document.getElementById('btnToggleAdmin');
  var boxAdminReasignar = document.getElementById('boxAdminReasignar');
  var selectNuevaHoja = document.getElementById('selectNuevaHoja');
  var inputPinAdmin = document.getElementById('inputPinAdmin');
  var btnEjecutarTraslado = document.getElementById('btnEjecutarTraslado');
  var mensajeAdmin = document.getElementById('mensajeAdmin');

  var formRegistro = document.getElementById('formRegistro');
  var bloqueActualizacionDatos = document.getElementById('bloqueActualizacionDatos');
  var subtituloFormulario = document.getElementById('subtituloFormulario');
  var selectEstudia = document.getElementById('selectEstudia');
  var inputDondeEstudia = document.getElementById('inputDondeEstudia');
  var selectSubtutor = document.getElementById('selectSubtutor');
  var grupoCantonUbicacion = document.getElementById('grupoCantonUbicacion');
  var selectCantonUbicado = document.getElementById('selectCantonUbicado');
  var inputObservacion = document.getElementById('inputObservacion');

  var inputFotoCamara = document.getElementById('inputFotoCamara');
  var inputFotoGaleria = document.getElementById('inputFotoGaleria');
  var previewContainer = document.getElementById('previewContainer');
  var imgPreview = document.getElementById('imgPreview');
  var btnQuitarFoto = document.getElementById('btnQuitarFoto');
  var btnDiaTrabajado = document.getElementById('btnDiaTrabajado');
  var btnGuardar = document.getElementById('btnGuardar');
  var mensajeGuardado = document.getElementById('mensajeGuardado');

  var seccionCertificados = document.getElementById('seccionCertificados');
  var formCertificado = document.getElementById('formCertificado');
  var selectPlataformaCert = document.getElementById('selectPlataformaCert');
  var selectSemanaCert = document.getElementById('selectSemanaCert');
  var inputNombreCurso = document.getElementById('inputNombreCurso');
  var inputCertCamara = document.getElementById('inputCertCamara');
  var inputArchivoCertificado = document.getElementById('inputArchivoCertificado');
  var previewCertContainer = document.getElementById('previewCertContainer');
  var imgCertPreview = document.getElementById('imgCertPreview');
  var lblInfoPesoCert = document.getElementById('lblInfoPesoCert');
  var btnQuitarCert = document.getElementById('btnQuitarCert');
  var btnSubirCertificado = document.getElementById('btnSubirCertificado');
  var mensajeCertificado = document.getElementById('mensajeCertificado');

  var registroActual = null;
  var fotoBase64 = '';
  var fotoMime = 'image/jpeg';
  var certBase64 = '';
  var certMime = 'image/jpeg';
  var cacheBuscar = {};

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

  function leerEstadoLocal(ced) {
    try {
      var raw = localStorage.getItem('jea4_reg_' + ced);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function guardarEstadoLocal(ced, obj) {
    if (!ced) return;
    try {
      var prev = leerEstadoLocal(ced) || {};
      var merged = Object.assign({}, prev, obj, { ts: Date.now() });
      localStorage.setItem('jea4_reg_' + ced, JSON.stringify(merged));
    } catch (e) {}
  }

  function getFotosNum(reg) {
    if (!reg) return 0;
    var vals = [reg.fotosGuardadas, reg.fotosActuales, reg.fotos_actuales, reg.vecesValidadoConFoto];
    for (var i = 0; i < vals.length; i++) {
      if (vals[i] !== undefined && vals[i] !== null && vals[i] !== '') {
        var n = Number(vals[i]);
        if (isFinite(n) && n >= 0) return n;
      }
    }
    return 0;
  }

  function getCertsNum(reg) {
    if (!reg) return 0;
    var vals = [reg.certificadosSubidos, reg.totalCertificados];
    for (var i = 0; i < vals.length; i++) {
      if (vals[i] !== undefined && vals[i] !== null && vals[i] !== '') {
        var n = Number(vals[i]);
        if (isFinite(n) && n >= 0) return n;
      }
    }
    return 0;
  }

  function actualizarAlertaFotos(numFotos) {
    if (!alertaFaltaActividades) return;
    var n = isFinite(Number(numFotos)) ? Number(numFotos) : 0;
    if (n < META_FOTOS_MINIMAS) {
      if (lblDetalleFaltaFotos) {
        lblDetalleFaltaFotos.textContent = n + ' de ' + META_FOTOS_MINIMAS + ' fotos mínimas';
      }
      alertaFaltaActividades.classList.remove('hidden');
    } else {
      alertaFaltaActividades.classList.add('hidden');
    }
  }

  function fetchRapido(url, ms) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 8000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  function postRapido(payload, ms, permitirSinFoto) {
    var cuerpo = Object.assign({}, payload);
    function intento(n, datos) {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 8500) : null;
      return fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(datos),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).catch(function (err) {
        if (timer) clearTimeout(timer);
        if (n < 3) {
          var siguienteDatos = (permitirSinFoto && n === 2)
            ? Object.assign({}, datos, { selfieBase64: '', omitidaPorTrafico: true })
            : datos;
          return new Promise(function (res) { setTimeout(res, 220 * n); })
            .then(function () { return intento(n + 1, siguienteDatos); });
        }
        throw err;
      });
    }
    return intento(1, cuerpo);
  }

  function buscarCedula(ced, forzar) {
    if (!forzar && cacheBuscar[ced] && (Date.now() - cacheBuscar[ced].ts) < 180000) {
      return Promise.resolve(cacheBuscar[ced].data);
    }
    var url = API_ENDPOINT + '?action=buscar&cedula=' + encodeURIComponent(ced) + '&_t=' + Date.now();
    function run(n) {
      if (n === 2 && btnBuscar) btnBuscar.textContent = 'Acelerando...';
      if (n === 3 && btnBuscar) btnBuscar.textContent = 'Reintentando...';
      return fetchRapido(url, 8000).then(function (json) {
        if (json && json.ok && json.encontrado) {
          cacheBuscar[ced] = { ts: Date.now(), data: json };
        }
        return json;
      }).catch(function (err) {
        if (n < 3) {
          return new Promise(function (res) { setTimeout(res, 200 * n); })
            .then(function () { return run(n + 1); });
        }
        throw err;
      });
    }
    return run(1);
  }

  function esElegibleCert(reg) {
    if (!reg) return false;
    var txt = [
      reg.hojaOrigen, reg.hojaBase, reg.canton, reg.cantonUbicado,
      reg.grupoApoyo, reg.subtutor, reg.observacion
    ].map(function (x) { return String(x || '').toLowerCase(); }).join(' | ');
    return txt.indexOf('grupo prioritario') !== -1 || txt.indexOf('prioritario') !== -1 ||
           Boolean(reg.reasignadoPorTutor) || txt.indexOf('trasladado desde') !== -1;
  }

  function renderFicha(reg) {
    var loc = leerEstadoLocal(reg.cedula);
    var fotosSrv = getFotosNum(reg);
    var certsSrv = getCertsNum(reg);
    var fotosLoc = loc && isFinite(Number(loc.fotosGuardadas)) ? Number(loc.fotosGuardadas) : 0;
    var certsLoc = loc && isFinite(Number(loc.certificadosSubidos)) ? Number(loc.certificadosSubidos) : 0;

    reg.fotosGuardadas = Math.max(fotosSrv, fotosLoc);
    reg.fotosActuales = reg.fotosGuardadas;
    reg.certificadosSubidos = Math.max(certsSrv, certsLoc);

    if (loc) {
      if (loc.yaActualizo) reg.yaActualizo = true;
      if (loc.estudia && (!reg.estudia || reg.estudia === 'Por confirmar')) reg.estudia = loc.estudia;
      if (loc.subtutor && (!reg.subtutor || reg.subtutor === 'Sin asignar')) reg.subtutor = loc.subtutor;
      if (loc.hojaOrigen && (!reg.hojaOrigen || reg.hojaOrigen === 'No Presentados' || reg.hojaOrigen === 'Sin Cantón')) {
        reg.hojaOrigen = loc.hojaOrigen;
      }
      if (loc.reasignadoPorTutor) reg.reasignadoPorTutor = true;
    }

    if (lblNombre) lblNombre.textContent = reg.nombre || '—';
    if (lblCedula) lblCedula.textContent = reg.cedula || '—';
    if (lblCanton) lblCanton.textContent = reg.canton || '—';
    if (lblHojaActual) lblHojaActual.textContent = reg.hojaOrigen || '—';
    if (lblTutor) lblTutor.textContent = reg.tutorGeneral || '—';
    if (lblHorario) lblHorario.textContent = reg.horario || 'Por confirmar';
    if (lblGrupoApoyo) lblGrupoApoyo.textContent = reg.grupoApoyo || '—';
    if (lblSubtutorActual) lblSubtutorActual.textContent = reg.subtutor || 'Sin asignar';
    if (lblEstudiaActual) lblEstudiaActual.textContent = reg.estudia || 'Por confirmar';
    if (lblFotosGuardadas) lblFotosGuardadas.textContent = String(reg.fotosGuardadas);
    if (lblCertificadosSubidos) lblCertificadosSubidos.textContent = String(reg.certificadosSubidos);

    actualizarAlertaFotos(reg.fotosGuardadas);

    limpiarFoto();
    limpiarCert();
    if (inputObservacion) inputObservacion.value = '';

    var sinUb = reg.hojaOrigen === 'No Presentados' || reg.hojaOrigen === 'Sin Cantón';
    if (grupoCantonUbicacion && selectCantonUbicado) {
      if (!reg.yaActualizo && sinUb) {
        grupoCantonUbicacion.classList.remove('hidden');
        selectCantonUbicado.required = true;
      } else {
        grupoCantonUbicacion.classList.add('hidden');
        selectCantonUbicado.required = false;
        selectCantonUbicado.value = '';
      }
    }

    if (seccionCertificados) {
      seccionCertificados.classList.toggle('hidden', !esElegibleCert(reg));
    }

    if (reg.yaActualizo) {
      if (badgeEstado) {
        badgeEstado.textContent = 'Datos Confirmados';
        badgeEstado.className = 'badge badge-done';
      }
      if (bloqueActualizacionDatos) bloqueActualizacionDatos.classList.add('hidden');
      if (selectEstudia) selectEstudia.required = false;
      if (selectSubtutor) selectSubtutor.required = false;
      if (typeof window.toggleCampoDondeEstudia === 'function') {
        window.toggleCampoDondeEstudia('No');
      }
      if (subtituloFormulario) {
        subtituloFormulario.textContent = 'Datos base confirmados. Sube aquí tu nueva fotografía de asistencia o registra un día trabajado.';
      }
      if (btnGuardar) btnGuardar.textContent = 'Subir Nueva Evidencia Fotográfica';
    } else {
      if (badgeEstado) {
        badgeEstado.textContent = 'Pendiente';
        badgeEstado.className = 'badge badge-pending';
      }
      if (bloqueActualizacionDatos) bloqueActualizacionDatos.classList.remove('hidden');
      if (selectEstudia) { selectEstudia.required = true; selectEstudia.value = ''; }
      if (selectSubtutor) { selectSubtutor.required = true; selectSubtutor.value = ''; }
      if (typeof window.toggleCampoDondeEstudia === 'function') {
        window.toggleCampoDondeEstudia('');
      }
      if (subtituloFormulario) {
        subtituloFormulario.textContent = 'Confirma si estudias actualmente, verifica tu subtutor y adjunta tu fotografía de asistencia.';
      }
      if (btnGuardar) btnGuardar.textContent = 'Guardar Registro y Subir Evidencia';
    }
  }

  if (inputCedula) {
    inputCedula.addEventListener('input', function () {
      var limpia = inputCedula.value.replace(/\D/g, '').slice(0, 10);
      if (inputCedula.value !== limpia) inputCedula.value = limpia;
      if (limpia.length === 10) {
        buscarCedula(limpia, false).catch(function () {});
      }
    });
  }

  if (formBuscar) {
    formBuscar.addEventListener('submit', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();

      var ced = (inputCedula ? inputCedula.value : '').trim();
      if (!/^[0-9]{10}$/.test(ced)) {
        mostrarAlerta(mensajeBusqueda, 'Ingresa un número de cédula válido de 10 dígitos.', 'error');
        return;
      }

      ocultarAlerta(mensajeBusqueda);
      ocultarAlerta(mensajeGuardado);
      ocultarAlerta(mensajeAdmin);
      ocultarAlerta(mensajeCertificado);
      if (seccionResultado) seccionResultado.classList.add('hidden');

      if (btnBuscar) {
        btnBuscar.disabled = true;
        btnBuscar.textContent = 'Buscando...';
      }

      buscarCedula(ced, false).then(function (data) {
        if (!data || !data.ok) {
          mostrarAlerta(mensajeBusqueda, (data && data.error) || 'Error al consultar el registro.', 'error');
          return;
        }
        if (!data.encontrado) {
          mostrarAlerta(mensajeBusqueda, 'No se encontró ningún beneficiario con la cédula ' + ced + ' en la Base Maestra V12.', 'error');
          return;
        }

        registroActual = data.registro;
        renderFicha(registroActual);
        if (seccionResultado) seccionResultado.classList.remove('hidden');
      }).catch(function () {
        mostrarAlerta(mensajeBusqueda, 'El servidor tardó en responder. Pulsa "Buscar Registro" nuevamente.', 'error');
      }).finally(function () {
        if (btnBuscar) {
          btnBuscar.disabled = false;
          btnBuscar.textContent = 'Buscar Registro';
        }
      });
    });
  }

  if (btnToggleAdmin && boxAdminReasignar) {
    btnToggleAdmin.addEventListener('click', function () {
      boxAdminReasignar.classList.toggle('hidden');
      ocultarAlerta(mensajeAdmin);
    });
  }

  if (btnEjecutarTraslado) {
    btnEjecutarTraslado.addEventListener('click', function () {
      if (!registroActual) return;
      var nuevaHoja = (selectNuevaHoja ? selectNuevaHoja.value : '').trim();
      var pin = (inputPinAdmin ? inputPinAdmin.value : '').trim();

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

      postRapido({
        token: TOKEN,
        action: 'reasignar_hoja',
        cedula: registroActual.cedula,
        nuevaHoja: nuevaHoja,
        pin: pin
      }, 8500, false).then(function (data) {
        if (!data || !data.ok) {
          mostrarAlerta(mensajeAdmin, (data && data.error) || 'No se pudo completar el traslado.', 'error');
          return;
        }

        delete cacheBuscar[registroActual.cedula];
        if (data.registro) {
          registroActual = data.registro;
          registroActual.reasignadoPorTutor = true;
          guardarEstadoLocal(registroActual.cedula, {
            hojaOrigen: registroActual.hojaOrigen || nuevaHoja,
            reasignadoPorTutor: true
          });
          renderFicha(registroActual);
        } else {
          registroActual.hojaOrigen = data.hojaDestino || nuevaHoja;
          registroActual.reasignadoPorTutor = true;
          guardarEstadoLocal(registroActual.cedula, {
            hojaOrigen: registroActual.hojaOrigen,
            reasignadoPorTutor: true
          });
          renderFicha(registroActual);
        }

        if (inputPinAdmin) inputPinAdmin.value = '';
        if (selectNuevaHoja) selectNuevaHoja.value = '';
        mostrarAlerta(
          mensajeAdmin,
          '✓ Registro trasladado correctamente a "' + (data.hojaDestino || nuevaHoja) + '". Sección de certificados habilitada.',
          'success'
        );
      }).catch(function () {
        mostrarAlerta(mensajeAdmin, 'Error de red al intentar trasladar el registro.', 'error');
      }).finally(function () {
        btnEjecutarTraslado.disabled = false;
        btnEjecutarTraslado.textContent = 'Ejecutar Traslado';
      });
    });
  }

  function dibujarCanvas(drawable, wOrig, hOrig, maxW, calidad) {
    var w = wOrig;
    var h = hOrig;
    if (w > maxW) {
      h = Math.max(1, Math.round((h * maxW) / w));
      w = maxW;
    }
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('No se pudo inicializar canvas');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(drawable, 0, 0, w, h);
    var dataUrl = canvas.toDataURL('image/jpeg', calidad);
    var base64 = (dataUrl.split(',')[1] || '').trim();
    canvas.width = 1;
    canvas.height = 1;
    if (!base64 || base64.length < 100) throw new Error('Imagen vacía');
    var pesoKb = Math.round((base64.length * 3) / 4 / 1024);
    return { dataUrl: dataUrl, base64: base64, mime: 'image/jpeg', pesoKb: pesoKb };
  }

  function comprimirArchivo(file, maxW, calidad, okCb, errCb) {
    if (!file) return;
    if (!file.type || file.type.indexOf('image/') !== 0) {
      errCb('Selecciona únicamente una imagen JPG o PNG (no PDF).');
      return;
    }

    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        try {
          okCb(dibujarCanvas(img, img.width, img.height, maxW, calidad));
        } catch (e) {
          errCb('No se pudo comprimir la imagen en este dispositivo.');
        }
      };
      img.onerror = function () {
        errCb('No se pudo decodificar la imagen.');
      };
      img.src = ev.target.result;
    };
    reader.onerror = function () {
      errCb('No se pudo leer el archivo de imagen.');
    };
    reader.readAsDataURL(file);
  }

  function manejarFoto(file) {
    if (!file) return;
    if (btnGuardar) {
      btnGuardar.disabled = true;
      btnGuardar.textContent = 'Optimizando foto...';
    }
    comprimirArchivo(file, 680, 0.58, function (res) {
      fotoBase64 = res.base64;
      fotoMime = res.mime;
      if (imgPreview) imgPreview.src = res.dataUrl;
      if (previewContainer) previewContainer.classList.remove('hidden');
      ocultarAlerta(mensajeGuardado);
      if (btnGuardar) {
        btnGuardar.disabled = false;
        btnGuardar.textContent = (registroActual && registroActual.yaActualizo)
          ? 'Subir Nueva Evidencia Fotográfica'
          : 'Guardar Registro y Subir Evidencia';
      }
    }, function (msg) {
      limpiarFoto();
      mostrarAlerta(mensajeGuardado, msg, 'error');
      if (btnGuardar) {
        btnGuardar.disabled = false;
        btnGuardar.textContent = (registroActual && registroActual.yaActualizo)
          ? 'Subir Nueva Evidencia Fotográfica'
          : 'Guardar Registro y Subir Evidencia';
      }
    });
  }

  if (inputFotoCamara) {
    inputFotoCamara.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) manejarFoto(e.target.files[0]);
      e.target.value = '';
    });
  }

  if (inputFotoGaleria) {
    inputFotoGaleria.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) manejarFoto(e.target.files[0]);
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

  function confirmarRegistroEnUI(actualizarDatos, estudia, subtutor, observacion, data, esDiaTrabajado) {
    var totalSrv = (data && data.fotosGuardadas !== undefined) ? Number(data.fotosGuardadas) : null;
    var nuevoTotal = (totalSrv !== null && isFinite(totalSrv))
      ? totalSrv
      : (getFotosNum(registroActual) + 1);

    registroActual.fotosGuardadas = nuevoTotal;
    registroActual.fotosActuales = nuevoTotal;
    if (lblFotosGuardadas) lblFotosGuardadas.textContent = String(nuevoTotal);
    actualizarAlertaFotos(nuevoTotal);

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
    }

    guardarEstadoLocal(registroActual.cedula, {
      fotosGuardadas: nuevoTotal,
      yaActualizo: Boolean(registroActual.yaActualizo),
      estudia: registroActual.estudia,
      subtutor: registroActual.subtutor,
      hojaOrigen: registroActual.hojaOrigen,
      reasignadoPorTutor: Boolean(registroActual.reasignadoPorTutor)
    });
    delete cacheBuscar[registroActual.cedula];

    if (actualizarDatos) {
      renderFicha(registroActual);
    } else {
      limpiarFoto();
      if (inputObservacion) inputObservacion.value = '';
      if (seccionCertificados) {
        seccionCertificados.classList.toggle('hidden', !esElegibleCert(registroActual));
      }
    }

    var extraCert = esElegibleCert(registroActual) ? ' ¡Sección de certificados habilitada!' : '';
    var extraDia = esDiaTrabajado ? ' (Día trabajado registrado sin foto)' : '';
    mostrarAlerta(
      mensajeGuardado,
      '✓ Registro guardado correctamente' + extraDia + '. Fotos guardadas: ' + nuevoTotal + '. Pestaña actual: "' + registroActual.hojaOrigen + '".' + extraCert,
      'success'
    );
  }

  if (btnDiaTrabajado) {
    btnDiaTrabajado.addEventListener('click', function () {
      if (!registroActual) return;

      var yaValidado = Boolean(registroActual.yaActualizo);
      var actualizarDatos = !yaValidado;
      var estudia = registroActual.estudia || '';
      var subtutor = registroActual.subtutor || '';
      var dondeEstudia = '';
      var cantonUbicado = registroActual.cantonUbicado || registroActual.hojaOrigen || '';
      var observacion = inputObservacion ? inputObservacion.value.trim() : '';

      if (actualizarDatos) {
        estudia = selectEstudia ? selectEstudia.value.trim() : '';
        subtutor = selectSubtutor ? selectSubtutor.value.trim() : '';
        dondeEstudia = inputDondeEstudia ? inputDondeEstudia.value.trim() : '';

        if (!estudia || !subtutor) {
          mostrarAlerta(mensajeGuardado, 'Completa si estudias actualmente y selecciona tu subtutor o reasignación.', 'error');
          return;
        }
        if (estudia === 'Sí') {
          if (!dondeEstudia) {
            mostrarAlerta(mensajeGuardado, 'Indica dónde estudias (Universidad, Instituto o Colegio).', 'error');
            if (inputDondeEstudia) inputDondeEstudia.focus();
            return;
          }
          observacion = observacion ? ('Estudia en: ' + dondeEstudia + ' | ' + observacion) : ('Estudia en: ' + dondeEstudia);
        }
        var sinUb = registroActual.hojaOrigen === 'No Presentados' || registroActual.hojaOrigen === 'Sin Cantón';
        if (sinUb) {
          cantonUbicado = selectCantonUbicado ? selectCantonUbicado.value.trim() : '';
          if (!cantonUbicado) {
            mostrarAlerta(mensajeGuardado, 'Selecciona el cantón donde realiza actividades.', 'error');
            return;
          }
        }
      }

      var origTxt = btnDiaTrabajado.textContent;
      btnDiaTrabajado.disabled = true;
      if (btnGuardar) btnGuardar.disabled = true;
      btnDiaTrabajado.textContent = 'Registrando día...';
      ocultarAlerta(mensajeGuardado);

      postRapido({
        token: TOKEN,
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
      }, 8500, false).then(function (data) {
        if (data && data.ok === false && data.error) {
          mostrarAlerta(mensajeGuardado, data.error, 'error');
          return;
        }
        confirmarRegistroEnUI(actualizarDatos, estudia, subtutor, observacion, data, true);
      }).catch(function () {
        mostrarAlerta(mensajeGuardado, 'No se pudo confirmar el día trabajado en el servidor. Intenta de nuevo.', 'error');
      }).finally(function () {
        btnDiaTrabajado.disabled = false;
        if (btnGuardar) btnGuardar.disabled = false;
        btnDiaTrabajado.textContent = origTxt;
      });
    });
  }

  if (formRegistro) {
    formRegistro.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!registroActual) return;

      var yaValidado = Boolean(registroActual.yaActualizo);
      var actualizarDatos = !yaValidado;
      var estudia = registroActual.estudia || '';
      var subtutor = registroActual.subtutor || '';
      var dondeEstudia = '';
      var cantonUbicado = registroActual.cantonUbicado || registroActual.hojaOrigen || '';
      var observacion = yaValidado ? '' : (inputObservacion ? inputObservacion.value.trim() : '');

      if (actualizarDatos) {
        estudia = selectEstudia ? selectEstudia.value.trim() : '';
        subtutor = selectSubtutor ? selectSubtutor.value.trim() : '';
        dondeEstudia = inputDondeEstudia ? inputDondeEstudia.value.trim() : '';

        if (!estudia || !subtutor) {
          mostrarAlerta(mensajeGuardado, 'Completa si estudias actualmente y selecciona tu subtutor o reasignación.', 'error');
          return;
        }
        if (estudia === 'Sí') {
          if (!dondeEstudia) {
            mostrarAlerta(mensajeGuardado, 'Indica dónde estudias (Universidad, Instituto o Colegio).', 'error');
            if (inputDondeEstudia) inputDondeEstudia.focus();
            return;
          }
          observacion = observacion ? ('Estudia en: ' + dondeEstudia + ' | ' + observacion) : ('Estudia en: ' + dondeEstudia);
        }
        var sinUb = registroActual.hojaOrigen === 'No Presentados' || registroActual.hojaOrigen === 'Sin Cantón';
        if (sinUb) {
          cantonUbicado = selectCantonUbicado ? selectCantonUbicado.value.trim() : '';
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

      if (btnGuardar) {
        btnGuardar.disabled = true;
        btnGuardar.textContent = 'Guardando en nube...';
      }
      if (btnDiaTrabajado) btnDiaTrabajado.disabled = true;
      ocultarAlerta(mensajeGuardado);

      postRapido({
        token: TOKEN,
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
      }, 8500, true).then(function (data) {
        if (data && data.ok === false && data.error) {
          mostrarAlerta(mensajeGuardado, data.error, 'error');
          return;
        }
        confirmarRegistroEnUI(actualizarDatos, estudia, subtutor, observacion, data, false);
      }).catch(function () {
        mostrarAlerta(mensajeGuardado, 'No se pudo confirmar el guardado en el servidor. Intenta de nuevo.', 'error');
      }).finally(function () {
        if (btnGuardar) {
          btnGuardar.disabled = false;
          btnGuardar.textContent = (registroActual && registroActual.yaActualizo)
            ? 'Subir Nueva Evidencia Fotográfica'
            : 'Guardar Registro y Subir Evidencia';
        }
        if (btnDiaTrabajado) btnDiaTrabajado.disabled = false;
      });
    });
  }

  function manejarCert(file) {
    if (!file) return;
    if (btnSubirCertificado) {
      btnSubirCertificado.disabled = true;
      btnSubirCertificado.textContent = 'Optimizando imagen...';
    }
    comprimirArchivo(file, 800, 0.6, function (res) {
      certBase64 = res.base64;
      certMime = res.mime;
      if (imgCertPreview) imgCertPreview.src = res.dataUrl;
      if (lblInfoPesoCert) lblInfoPesoCert.textContent = 'Imagen optimizada (~' + res.pesoKb + ' KB · JPG)';
      if (previewCertContainer) previewCertContainer.classList.remove('hidden');
      ocultarAlerta(mensajeCertificado);
      if (btnSubirCertificado) {
        btnSubirCertificado.disabled = false;
        btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
      }
    }, function (msg) {
      limpiarCert();
      mostrarAlerta(mensajeCertificado, msg, 'error');
      if (btnSubirCertificado) {
        btnSubirCertificado.disabled = false;
        btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
      }
    });
  }

  if (inputCertCamara) {
    inputCertCamara.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) manejarCert(e.target.files[0]);
      e.target.value = '';
    });
  }

  if (inputArchivoCertificado) {
    inputArchivoCertificado.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) manejarCert(e.target.files[0]);
      e.target.value = '';
    });
  }

  function limpiarCert() {
    certBase64 = '';
    certMime = 'image/jpeg';
    if (imgCertPreview) imgCertPreview.removeAttribute('src');
    if (previewCertContainer) previewCertContainer.classList.add('hidden');
    if (inputCertCamara) inputCertCamara.value = '';
    if (inputArchivoCertificado) inputArchivoCertificado.value = '';
  }

  if (btnQuitarCert) btnQuitarCert.addEventListener('click', limpiarCert);

  if (formCertificado) {
    formCertificado.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!registroActual) return;

      if (!esElegibleCert(registroActual)) {
        mostrarAlerta(mensajeCertificado, 'Esta sección aplica solo para Grupo Prioritario o jóvenes reasignados por tutor.', 'error');
        return;
      }

      var plataforma = selectPlataformaCert ? selectPlataformaCert.value.trim() : '';
      var semana = selectSemanaCert ? selectSemanaCert.value.trim() : '';
      var nombreCurso = inputNombreCurso ? inputNombreCurso.value.trim() : '';

      if (!plataforma || !semana || !nombreCurso) {
        mostrarAlerta(mensajeCertificado, 'Completa la plataforma, la semana y el nombre del curso aprobado.', 'error');
        return;
      }
      if (!certBase64) {
        mostrarAlerta(mensajeCertificado, 'Adjunta o toma una foto legible de tu certificado (JPG/PNG).', 'error');
        return;
      }

      if (btnSubirCertificado) {
        btnSubirCertificado.disabled = true;
        btnSubirCertificado.textContent = 'Subiendo certificado...';
      }
      ocultarAlerta(mensajeCertificado);

      var obsCert = 'CERTIFICADO [' + semana + '] · ' + plataforma + ' · Curso: ' + nombreCurso;
      postRapido({
        token: TOKEN,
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
      }, 8500, true).then(function (data) {
        if (data && data.ok === false && data.error) {
          mostrarAlerta(mensajeCertificado, data.error, 'error');
          return;
        }

        var certsSrv = (data && data.certificadosSubidos !== undefined) ? Number(data.certificadosSubidos) : null;
        var nuevoCerts = (certsSrv !== null && isFinite(certsSrv))
          ? certsSrv
          : (getCertsNum(registroActual) + 1);

        registroActual.certificadosSubidos = nuevoCerts;
        if (lblCertificadosSubidos) lblCertificadosSubidos.textContent = String(nuevoCerts);
        guardarEstadoLocal(registroActual.cedula, { certificadosSubidos: nuevoCerts });
        delete cacheBuscar[registroActual.cedula];

        if (inputNombreCurso) inputNombreCurso.value = '';
        limpiarCert();
        mostrarAlerta(mensajeCertificado, '✓ Certificado de "' + nombreCurso + '" (' + semana + ') registrado correctamente.', 'success');
      }).catch(function () {
        mostrarAlerta(mensajeCertificado, 'No se pudo confirmar el certificado en el servidor. Intenta de nuevo.', 'error');
      }).finally(function () {
        if (btnSubirCertificado) {
          btnSubirCertificado.disabled = false;
          btnSubirCertificado.textContent = '📤 Subir Foto de Certificado';
        }
      });
    });
  }
})();
