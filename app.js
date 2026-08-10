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
        if(isNaN(S) || isNaN(V1)) return alert("Ingrese valores válidos");
        core.clearLog();
        core.calculateNominal(S, V1, V2, f);
        ctrl.updateLog();
    },

    processSC: () => {
        const Vsc = parseFloat(document.getElementById('Vsc').value);
        const Isc = parseFloat(document.getElementById('Isc').value);
        const Psc = parseFloat(document.getElementById('Psc').value);
        const side = document.getElementById('SideSC').value;
        core.processSC(Vsc, Isc, Psc, side);
        ctrl.updateLog();
    },

    processOC: () => {
        const Voc = parseFloat(document.getElementById('Voc').value);
        const Ioc = parseFloat(document.getElementById('Ioc').value);
        const Poc = parseFloat(document.getElementById('Poc').value);
        const side = document.getElementById('SideOC').value;
        core.processOC(Voc, Ioc, Poc, side);
        ctrl.updateLog();
    },

    setReference: () => {
        const side = document.getElementById('RefSide').value;
        core.calculateFinalParameters(side);
        ctrl.updateLog();
    },

    solveAndPerformance: () => {
        const k = parseFloat(document.getElementById('LoadPercent').value);
        const pf = parseFloat(document.getElementById('PF').value);
        const type = document.getElementById('LoadType').value;
        core.solveFullCircuit(k, pf, type);
        ctrl.updateLog();
        ctrl.renderTable();
    },

    renderTable: () => {
        const tbody = document.querySelector('#resumenTable tbody');
        const fmtRect = (c) => `${c.re.toFixed(4)} + j${c.im.toFixed(4)}`;
        const fmtPol = (c) => `${c.magnitude.toFixed(4)} ∠ ${c.phase.toFixed(2)}°`;
        
        const sVout = (core.refSide === 'Lado Primario') ? 'a * V2' : 'V2';
        const sIout = (core.refSide === 'Lado Primario') ? 'I2 / a' : 'I2';
        const sR1 = (core.refSide === 'Lado Primario') ? 'R1' : 'R1 / a²';
        const sR2 = (core.refSide === 'Lado Primario') ? 'a² * R2' : 'R2';

        const data = [
            ['Voltaje Entrada (V1)', fmtRect(core.V_in), fmtPol(core.V_in), 'V_in = E + I_in * Z1'],
            ['FP de Entrada', core.PF_in.toFixed(4), '-', 'cos(θV_in - θI_in)'],
            ['Voltaje Salida Ref.', fmtRect(core.V_out), fmtPol(core.V_out), sVout],
            ['Corriente Entrada (I1)', fmtRect(core.I_in), fmtPol(core.I_in), 'I1 = I2_ref + I0'],
            ['Corriente Salida Ref.', fmtRect(core.I_out), fmtPol(core.I_out), sIout],
            ['Corriente de Vacío (Io)', fmtRect(core.I_0), fmtPol(core.I_0), 'I0 = Ic + Im'],
            ['Resistencia Eq (Req)', core.Req.toFixed(4) + ' Ω', '-', 'R1 + R2_ref'],
            ['Reactancia Eq (Xeq)', core.Xeq.toFixed(4) + ' Ω', '-', 'X1 + X2_ref'],
            ['R1 referido', (core.Req/2).toFixed(4) + ' Ω', '-', sR1],
            ['R2 referido', (core.Req/2).toFixed(4) + ' Ω', '-', sR2],
            ['Conductancia (gc)', core.Gc.toFixed(8) + ' S', '-', 'P_fe / E²'],
            ['Susceptancia (bm)', core.Bm.toFixed(8) + ' S', '-', '√(Yo² - Gc²)'],
            ['Voltaje Inducido (E)', fmtRect(core.E_ind), fmtPol(core.E_ind), 'V_out + I_out * Z2'],
            ['Regulación', core.VoltageReg.toFixed(4) + ' %', '-', '(|V_nl| - |V_fl|) / |V_fl|'],
            ['Eficiencia', core.Efficiency.toFixed(4) + ' %', '-', '(P_out / P_in) * 100'],
            ['Eficiencia Máxima', core.max_efficiency.toFixed(4) + ' %', '-', 'P_cu = P_fe.']
        ];

        tbody.innerHTML = data.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('');
    }
};

function openTab(evt, tabName) {
    const contents = document.getElementsByClassName('tab-content');
    for (let c of contents) c.classList.remove('active');
    const links = document.getElementsByClassName('tab-link');
    for (let l of links) l.classList.remove('active');
    document.getElementById(tabName).classList.add('active');
    evt.currentTarget.classList.add('active');
}