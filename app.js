const core = new TransformerCore();

const ctrl = {
    updateLog: () => {
        const logDiv = document.getElementById('procedure-log');
        logDiv.innerHTML = core.stepLog.map(line => `<p style="margin: 2px 0;">${line}</p>`).join('');
        logDiv.scrollTop = logDiv.scrollHeight;
    },

    calculateNominal: () => {
        const S = parseFloat(document.getElementById('S_nom').value);
        const V1 = parseFloat(document.getElementById('V1_nom').value);
        const V2 = parseFloat(document.getElementById('V2_nom').value);
        const f = parseFloat(document.getElementById('f_nom').value);
        if(isNaN(S) || isNaN(V1)) return alert("Ingrese datos");
        core.clearLog();
        core.calculateNominal(S, V1, V2, f);
        ctrl.updateLog();
    },

    processSC: () => core.processSC(parseFloat(document.getElementById('Vsc').value), parseFloat(document.getElementById('Isc').value), parseFloat(document.getElementById('Psc').value), document.getElementById('SideSC').value),
    processOC: () => core.processOC(parseFloat(document.getElementById('Voc').value), parseFloat(document.getElementById('Ioc').value), parseFloat(document.getElementById('Poc').value), document.getElementById('SideOC').value),
    setReference: () => core.calculateFinalParameters(document.getElementById('RefSide').value),
    solveAndPerformance: () => {
        core.solveFullCircuit(parseFloat(document.getElementById('LoadPercent').value), parseFloat(document.getElementById('PF').value), document.getElementById('LoadType').value);
        ctrl.updateLog();
        ctrl.renderTable();
    },

    renderTable: () => {
        const tbody = document.querySelector('#resumenTable tbody');
        const fR = (c) => { const s = c.im >= 0 ? "+" : ""; return `${c.re.toFixed(4)} ${s} j${c.im.toFixed(4)}`; };
        const fP = (c) => `${c.magnitude.toFixed(4)} ∠ ${c.phase.toFixed(2)}°`;
        const a = core.a;

        const data = [
            ["--- VOLTAJES FÍSICOS (REALES) ---", "", "", ""],
            ['Voltaje Primario (V1)', fR(core.V1_phys), fP(core.V1_phys), 'Voltaje en bornes AT'],
            ['Voltaje Secundario (V2)', fR(core.V2_phys), fP(core.V2_phys), 'Voltaje en bornes BT'],
            ['Voltaje Inducido Primario (E1)', fR(core.E1_phys), fP(core.E1_phys), 'V1 - I1 * Z1'],
            ['Voltaje Inducido Secundario (E2)', fR(core.E2_phys), fP(core.E2_phys), 'V2 + I2 * Z2'],
            
            ["--- CORRIENTES FÍSICAS (REALES) ---", "", "", ""],
            ['Corriente Primaria (I1)', fR(core.I1_phys), fP(core.I1_phys), 'I1 = I2\' + I0 (si ref AT)'],
            ['Corriente Secundaria (I2)', fR(core.I2_phys), fP(core.I2_phys), 'Corriente de carga real'],
            
            ["--- VALORES REFERIDOS (CIRCUITO EQ) ---", "", "", ""],
            ['Voltaje Salida Ref (V2\')', fR(core.V_out_ref), fP(core.V_out_ref), core.refSide === 'Lado Primario' ? 'V2 * a' : 'V2'],
            ['Corriente Salida Ref (I2\')', fR(core.I_out_ref), fP(core.I_out_ref), core.refSide === 'Lado Primario' ? 'I2 / a' : 'I2'],
            ['Corriente de Vacío (Io)', fR(core.I_0), fP(core.I_0), 'Ic + Im'],
            
            ["--- IMPEDANCIAS FÍSICAS ---", "", "", ""],
            ['Resistencia Primaria (R1)', core.R1_phys.toFixed(4) + ' Ω', '-', 'Física'],
            ['Reactancia Primaria (X1)', core.X1_phys.toFixed(4) + ' Ω', '-', 'Física'],
            ['Resistencia Secundaria (R2)', core.R2_phys.toFixed(4) + ' Ω', '-', 'Física'],
            ['Reactancia Secundaria (X2)', core.X2_phys.toFixed(4) + ' Ω', '-', 'Física'],
            
            ["--- DESEMPEÑO ---", "", "", ""],
            ['FP de Entrada', core.PF_in.toFixed(4), '-', 'cos(θV1 - θI1)'],
            ['Regulación', core.VoltageReg.toFixed(4) + ' %', '-', 'Basado en V_ref'],
            ['Eficiencia', core.Efficiency.toFixed(4) + ' %', '-', '(Pout/Pin)*100'],
            ['Eficiencia Máxima', core.max_efficiency.toFixed(4) + ' %', '-', 'Pcu = Pfe']
        ];

        tbody.innerHTML = data.map(r => {
            const isHeader = r[1] === "";
            return `<tr style="${isHeader ? 'background:#eee; font-weight:bold;' : ''}">
                <td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td>
            </tr>`;
        }).join('');
    }
};

function openTab(evt, name) {
    const ts = document.getElementsByClassName('tab-content');
    for (let t of ts) t.classList.remove('active');
    const ls = document.getElementsByClassName('tab-link');
    for (let l of ls) l.classList.remove('active');
    document.getElementById(name).classList.add('active');
    evt.currentTarget.classList.add('active');
}