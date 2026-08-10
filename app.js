/**
 * ARCHIVO: app.js
 * CONTROLADOR DE LA INTERFAZ
 */

const core = new TransformerCore();

const ctrl = {
    // Actualiza la pizarra de procedimiento (Log)
    updateLog: () => {
        const logDiv = document.getElementById('procedure-log');
        logDiv.innerHTML = core.stepLog.map(line => `<p style="margin: 2px 0;">${line}</p>`).join('');
        logDiv.scrollTop = logDiv.scrollHeight;
    },

    // Paso 1: Captura datos nominales
    calculateNominal: () => {
        const S = parseFloat(document.getElementById('S_nom').value);
        const V1 = parseFloat(document.getElementById('V1_nom').value);
        const V2 = parseFloat(document.getElementById('V2_nom').value);
        const f = parseFloat(document.getElementById('f_nom').value);
        
        if (isNaN(S) || isNaN(V1) || isNaN(V2)) {
            return alert("Por favor, ingrese todos los datos nominales.");
        }
        
        core.clearLog();
        core.calculateNominal(S, V1, V2, f);
        ctrl.updateLog();
    },

    // Paso 2: Ensayo Cortocircuito
    processSC: () => {
        const Vsc = parseFloat(document.getElementById('Vsc').value);
        const Isc = parseFloat(document.getElementById('Isc').value);
        const Psc = parseFloat(document.getElementById('Psc').value);
        const side = document.getElementById('SideSC').value;
        
        if (isNaN(Vsc) || isNaN(Isc)) return alert("Complete los datos del ensayo SC");
        
        core.processSC(Vsc, Isc, Psc, side);
        ctrl.updateLog();
    },

    // Paso 3: Ensayo Circuito Abierto
    processOC: () => {
        const Voc = parseFloat(document.getElementById('Voc').value);
        const Ioc = parseFloat(document.getElementById('Ioc').value);
        const Poc = parseFloat(document.getElementById('Poc').value);
        const side = document.getElementById('SideOC').value;
        
        if (isNaN(Voc) || isNaN(Ioc)) return alert("Complete los datos del ensayo OC");
        
        core.processOC(Voc, Ioc, Poc, side);
        ctrl.updateLog();
    },

    // Paso 4: Referencia de parámetros
    setReference: () => {
        const side = document.getElementById('RefSide').value;
        core.calculateFinalParameters(side);
        ctrl.updateLog();
        alert("Parámetros referidos al " + side);
    },

    // Paso 5 y 6: Resolución con carga y desempeño
    solveAndPerformance: () => {
        const k = parseFloat(document.getElementById('LoadPercent').value);
        const pf = parseFloat(document.getElementById('PF').value);
        const type = document.getElementById('LoadType').value;
        
        if (isNaN(k) || isNaN(pf)) return alert("Defina las condiciones de carga");
        
        core.solveFullCircuit(k, pf, type);
        ctrl.updateLog();
        ctrl.renderTable();
    },

    // Renderizado de la tabla maestra extendida
    renderTable: () => {
        const tbody = document.querySelector('#resumenTable tbody');
        
        // Formateadores de números complejos
        const fR = (c) => {
            const sign = c.im >= 0 ? "+" : "";
            return `${c.re.toFixed(4)} ${sign} j${c.im.toFixed(4)}`;
        };
        const fP = (c) => `${c.magnitude.toFixed(4)} ∠ ${c.phase.toFixed(2)}°`;

        // Estructura de datos de la tabla (Fila: [Nombre, Rect, Polar, Ecuación])
        const data = [
            ["--- VALORES FÍSICOS (REALES EN BORNES) ---", "", "", ""],
            ['Voltaje Primario (V1)', fR(core.V1_phys), fP(core.V1_phys), 'Voltaje real AT'],
            ['Voltaje Secundario (V2)', fR(core.V2_phys), fP(core.V2_phys), 'Voltaje real BT'],
            ['Corriente Primaria (I1)', fR(core.I1_phys), fP(core.I1_phys), 'Corriente real AT'],
            ['Corriente Secundaria (I2)', fR(core.I2_phys), fP(core.I2_phys), 'Corriente real BT'],
            ['Voltaje Inducido (E1)', fR(core.E1_phys), fP(core.E1_phys), 'E1_real'],
            ['Voltaje Inducido (E2)', fR(core.E2_phys), fP(core.E2_phys), 'E2_real'],

            ["--- VALORES REFERIDOS (CIRCUITO EQUIVALENTE) ---", "", "", ""],
            ['Voltaje Salida Ref (V2\')', fR(core.V_out_ref), fP(core.V_out_ref), 'V_base'],
            ['Corriente Salida Ref (I2\')', fR(core.I_out_ref), fP(core.I_out_ref), 'I_base * k'],
            ['Voltaje Inducido Ref (E\')', fR(core.E_ref), fP(core.E_ref), 'V_out + I_out*Z2'],
            ['Corriente de Vacío (Io)', fR(core.I_0), fP(core.I_0), 'Ic + Im'],
            ['Caída Tensión Primaria (ΔV1)', fR(core.dV1), fP(core.dV1), 'I1 * Z1'],
            ['Caída Tensión Sec. Ref. (ΔV2\')', fR(core.dV2), fP(core.dV2), 'I2_ref * Z2_ref'],

            ["--- POTENCIAS Y PÉRDIDAS (MODELO PDF) ---", "", "", ""],
            ['Potencia de Salida (Pout)', core.P_out.toFixed(2) + ' W', '-', 'S_nom * k * FP'],
            ['Pérdidas Núcleo (Pfe)', core.P_core_loss.toFixed(2) + ' W', '-', 'Poc (Fijas)'],
            ['Pérdidas Cobre (Pcu)', core.P_cu_loss.toFixed(2) + ' W', '-', 'k² * Psc_nom'],
            ['Resistencia Eq (Req)', core.Req.toFixed(4) + ' Ω', '-', 'R1 + R2_ref'],
            ['Reactancia Eq (Xeq)', core.Xeq.toFixed(4) + ' Ω', '-', 'X1 + X2_ref'],

            ["--- DESEMPEÑO ---", "", "", ""],
            ['FP de Entrada', core.PF_in.toFixed(4), '-', 'cos(θV1 - θI1)'],
            ['Regulación de Tensión', core.VoltageReg.toFixed(4) + ' %', '-', '(|V1|-|V2\'|)/|V2\'|'],
            ['Eficiencia (η)', core.Efficiency.toFixed(4) + ' %', '-', 'Pout / (Pout+Pfe+Pcu)'],
            ['Eficiencia Máxima', core.max_efficiency.toFixed(4) + ' %', '-', `Al ${(core.k_max_eff * 100).toFixed(2)}% carga`]
        ];

        // Construir HTML de la tabla
        tbody.innerHTML = data.map(r => {
            const isHeader = r[1] === ""; // Si no tiene valores, es un encabezado de sección
            return `
                <tr style="${isHeader ? 'background-color: #f2f2f7; font-weight: bold; color: #007aff;' : ''}">
                    <td>${isHeader ? r[0] : '<strong>' + r[0] + '</strong>'}</td>
                    <td>${r[1]}</td>
                    <td>${r[2]}</td>
                    <td style="color: #8e8e93; font-style: italic; font-size: 0.9em;">${r[3]}</td>
                </tr>
            `;
        }).join('');
    }
};

// Función para el manejo de navegación entre pestañas
function openTab(evt, tabName) {
    const contents = document.getElementsByClassName('tab-content');
    for (let c of contents) c.classList.remove('active');
    
    const links = document.getElementsByClassName('tab-link');
    for (let l of links) l.classList.remove('active');
    
    document.getElementById(tabName).classList.add('active');
    evt.currentTarget.classList.add('active');
    
    // Auto-scroll al inicio de la pestaña en móvil
    window.scrollTo(0, 0);
}