class TransformerCore {
    constructor() {
        this.stepLog = [];
        this.a = 1;
    }

    log(msg) { this.stepLog.push(msg); }
    clearLog() { this.stepLog = []; }

    calculateNominal(S, V1, V2, f) {
        this.S_nom = S; this.V1_nom = V1; this.V2_nom = V2; this.f = f;
        this.a = V1 / V2;
        this.I1_nom = S / V1;
        this.I2_nom = S / V2;
        this.log("--- PASO 1: DATOS DEL TRANSFORMADOR ---");
        this.log(`a = V1/V2 = ${V1.toFixed(2)}/${V2.toFixed(2)} = ${this.a.toFixed(4)}`);
        this.log(`I1_nom = ${this.I1_nom.toFixed(4)} A, I2_nom = ${this.I2_nom.toFixed(4)} A`);
        this.log(" ");
    }

    processSC(Vsc, Isc, Psc, side) {
        this.sideSC = side;
        this.Vsc = Vsc; this.Isc = Isc; this.Psc = Psc;
        this.Zsc_test = Vsc / Isc;
        this.Rsc_test = Psc / (Isc ** 2);
        this.Xsc_test = Math.sqrt(Math.abs(this.Zsc_test ** 2 - this.Rsc_test ** 2));
        
        this.log("--- PASO 2: ENSAYO DE CORTOCIRCUITO ---");
        this.log(`Zsc = Vsc / Isc = ${Vsc.toFixed(2)} / ${Isc.toFixed(2)} = ${this.Zsc_test.toFixed(4)} Ω`);
        this.log(`Rsc = Psc / Isc² = ${Psc.toFixed(2)} / (${Isc.toFixed(2)})² = ${this.Rsc_test.toFixed(4)} Ω`);
        this.log(`Xsc = √(Zsc² - Rsc²) = ${this.Xsc_test.toFixed(4)} Ω`);
        this.log(`Ensayo realizado en el lado de: ${side}`);
        this.log(" ");
    }

    processOC(Voc, Ioc, Poc, side) {
        this.sideOC = side;
        this.Voc = Voc; this.Ioc = Ioc; this.Poc = Poc;
        const Yoc = Ioc / Voc;
        this.Gc_test = Poc / (Voc ** 2);
        this.Bm_test = Math.sqrt(Math.abs(Yoc ** 2 - this.Gc_test ** 2));
        
        this.log("--- PASO 3: ENSAYO DE CIRCUITO ABIERTO ---");
        this.log(`Yoc = Ioc / Voc = ${Yoc.toFixed(6)} S`);
        this.log(`Gc = Poc / Voc² = ${this.Gc_test.toFixed(8)} S`);
        this.log(`Bm = √(Yoc² - Gc²) = ${this.Bm_test.toFixed(8)} S`);
        this.log(`Rama paralelo: Yo = (${this.Gc_test.toFixed(8)} - j${this.Bm_test.toFixed(8)}) S`);
        this.log(`Ensayo realizado en el lado de: ${side}`);
        this.log(" ");
    }

    calculateFinalParameters(targetSide) {
        this.refSide = targetSide;
        const isV1High = this.V1_nom > this.V2_nom;
        const sideSC_isV1 = (this.sideSC === 'Alta Tensión' && isV1High) || (this.sideSC === 'Baja Tensión' && !isV1High);
        const target_isV1 = targetSide === 'Lado Primario';

        if (sideSC_isV1 === target_isV1) {
            this.Req = this.Rsc_test; this.Xeq = this.Xsc_test;
        } else {
            const factor = target_isV1 ? (this.a ** 2) : (1 / (this.a ** 2));
            this.Req = this.Rsc_test * factor; this.Xeq = this.Xsc_test * factor;
        }

        const sideOC_isV1 = (this.sideOC === 'Alta Tensión' && isV1High) || (this.sideOC === 'Baja Tensión' && !isV1High);
        if (sideOC_isV1 === target_isV1) {
            this.Gc = this.Gc_test; this.Bm = this.Bm_test;
        } else {
            const factor = target_isV1 ? (1 / (this.a ** 2)) : (this.a ** 2);
            this.Gc = this.Gc_test * factor; this.Bm = this.Bm_test * factor;
        }
        this.Rc = 1 / this.Gc; this.Xm = 1 / this.Bm;

        this.log("--- PASO 4: REFERENCIA DE PARÁMETROS ---");
        this.log(`Referencia elegida: ${targetSide}`);
        this.log(`Req = ${this.Req.toFixed(4)} Ω | Xeq = ${this.Xeq.toFixed(4)} Ω`);
        this.log(`Rc = ${this.Rc.toFixed(2)} Ω | Xm = ${this.Xm.toFixed(2)} Ω`);
        this.log(" ");
    }

    solveFullCircuit(percent, pf, type) {
        this.loadPercent = percent / 100;
        this.powerFactor = pf;
        
        const V_out_mag = (this.refSide === 'Lado Primario') ? this.V1_nom : this.V2_nom;
        const I_out_nom = (this.refSide === 'Lado Primario') ? this.I1_nom : this.I2_nom;
        const phi = Math.acos(pf) * 180 / Math.PI;
        let theta_i = (type.includes('Atraso')) ? -phi : (type.includes('Adelanto') ? phi : 0);

        this.I_out = Complex.fromPolar(I_out_nom * this.loadPercent, theta_i);
        this.V_out = new Complex(V_out_mag, 0);
        const Z_half = new Complex(this.Req / 2, this.Xeq / 2);
        
        this.E_ind = this.V_out.add(this.I_out.mul(Z_half));
        this.I_fe = new Complex(this.E_ind.re * this.Gc, this.E_ind.im * this.Gc);
        this.I_mag = new Complex(this.E_ind.im * this.Bm, -this.E_ind.re * this.Bm);
        this.I_0 = this.I_fe.add(this.I_mag);
        this.I_in = this.I_out.add(this.I_0);
        this.V_in = this.E_ind.add(this.I_in.mul(Z_half));

        this.VoltageReg = ((this.V_in.magnitude - this.V_out.magnitude) / this.V_out.magnitude) * 100;
        this.P_out = this.V_out.magnitude * this.I_out.magnitude * pf;
        this.P_cu = (this.I_out.magnitude ** 2) * this.Req;
        this.P_core = (this.E_ind.magnitude ** 2) * this.Gc;
        this.Efficiency = (this.P_out / (this.P_out + this.P_cu + this.P_core)) * 100;

        // Eficiencia Máxima
        const I_nom_ref = (this.refSide === 'Lado Primario') ? this.I1_nom : this.I2_nom;
        const P_cu_nom = (I_nom_ref ** 2) * this.Req;
        this.k_max_eff = Math.sqrt(this.P_core / P_cu_nom);
        const P_out_max = (this.S_nom * this.k_max_eff) * pf;
        this.max_efficiency = (P_out_max / (P_out_max + 2 * this.P_core)) * 100;

        // Dentro de solveFullCircuit, al final:
// ... (cálculos anteriores de Efficiency)

// Calcular el ángulo entre V_in e I_in
const theta_v = this.V_in.phase;
const theta_i = this.I_in.phase;
const diff_fase_rad = (theta_v - theta_i) * Math.PI / 180;

this.PF_in = Math.cos(diff_fase_rad);

        this.log("--- PASO 6: RESOLUCIÓN CIRCUITO COMPLETO ---");
        this.log(`V_entrada = ${this.V_in.formatMatlab()} V`);
        this.log(`I_entrada = ${this.I_in.formatMatlab()} A`);
        this.log(" ");
        this.log("--- PASOS 8-10: DESEMPEÑO ---");
        this.log(`Regulación: ${this.VoltageReg.toFixed(4)} %`);
        this.log(`Eficiencia: ${this.Efficiency.toFixed(4)} %`);
        this.log(`Eficiencia Máxima: ${this.max_efficiency.toFixed(4)} % al ${(this.k_max_eff * 100).toFixed(2)}% de carga`);
    }
}
