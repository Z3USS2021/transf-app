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
        this.log(`Zsc_test = ${this.Zsc_test.toFixed(4)} Ω, Rsc_test = ${this.Rsc_test.toFixed(4)} Ω en ${side}`);
    }

    processOC(Voc, Ioc, Poc, side) {
        this.sideOC = side;
        const Yoc = Ioc / Voc;
        this.Gc_test = Poc / (Voc ** 2);
        this.Bm_test = Math.sqrt(Math.abs(Yoc ** 2 - this.Gc_test ** 2));
        this.log("--- PASO 3: ENSAYO DE CIRCUITO ABIERTO ---");
        this.log(`Gc_test = ${this.Gc_test.toFixed(8)} S, Bm_test = ${this.Bm_test.toFixed(8)} S en ${side}`);
    }

    calculateFinalParameters(targetSide) {
        this.refSide = targetSide;
        const isV1High = this.V1_nom > this.V2_nom;
        const sideSC_isV1 = (this.sideSC === 'Alta Tensión' && isV1High) || (this.sideSC === 'Baja Tensión' && !isV1High);
        const target_isV1 = targetSide === 'Lado Primario';

        // Impedancia Serie
        if (sideSC_isV1 === target_isV1) {
            this.Req = this.Rsc_test; this.Xeq = this.Xsc_test;
        } else {
            const factor = target_isV1 ? (this.a ** 2) : (1 / (this.a ** 2));
            this.Req = this.Rsc_test * factor; this.Xeq = this.Xsc_test * factor;
        }

        // Rama Paralelo
        const sideOC_isV1 = (this.sideOC === 'Alta Tensión' && isV1High) || (this.sideOC === 'Baja Tensión' && !isV1High);
        if (sideOC_isV1 === target_isV1) {
            this.Gc = this.Gc_test; this.Bm = this.Bm_test;
        } else {
            const factor = target_isV1 ? (1 / (this.a ** 2)) : (this.a ** 2);
            this.Gc = this.Gc_test * factor; this.Bm = this.Bm_test * factor;
        }
        this.Rc = 1 / this.Gc; this.Xm = 1 / this.Bm;

        // Parámetros Físicos Serie (Repartición 50/50)
        if (target_isV1) {
            this.R1_phys = this.Req / 2; this.X1_phys = this.Xeq / 2;
            this.R2_phys = (this.Req / 2) / (this.a ** 2); this.X2_phys = (this.Xeq / 2) / (this.a ** 2);
        } else {
            this.R1_phys = (this.Req / 2) * (this.a ** 2); this.X1_phys = (this.Xeq / 2) * (this.a ** 2);
            this.R2_phys = this.Req / 2; this.X2_phys = this.Xeq / 2;
        }

        this.log("--- PASO 4: PARÁMETROS FINALES ---");
        this.log(`Referencia: ${targetSide} | Req = ${this.Req.toFixed(4)} Ω`);
    }

    solveFullCircuit(percent, pf, type) {
        this.loadPercent = percent / 100;
        const V_base = (this.refSide === 'Lado Primario') ? this.V1_nom : this.V2_nom;
        const I_base = (this.refSide === 'Lado Primario') ? this.I1_nom : this.I2_nom;
        const phi = Math.acos(pf) * 180 / Math.PI;
        let theta_i = (type.includes('Atraso')) ? -phi : (type.includes('Adelanto') ? phi : 0);

        // 1. Valores en el circuito equivalente (Referidos)
        this.V_out_ref = new Complex(V_base, 0);
        this.I_out_ref = Complex.fromPolar(I_base * this.loadPercent, theta_i);

        const Z_ref = new Complex(this.Req / 2, this.Xeq / 2);
        
        this.E_ref = this.V_out_ref.add(this.I_out_ref.mul(Z_ref));
        this.I_fe = new Complex(this.E_ref.re * this.Gc, this.E_ref.im * this.Gc);
        this.I_mag = new Complex(this.E_ref.im * this.Bm, -this.E_ref.re * this.Bm);
        this.I_0 = this.I_fe.add(this.I_mag);
        this.I_in_ref = this.I_out_ref.add(this.I_0);
        this.V_in_ref = this.E_ref.add(this.I_in_ref.mul(Z_ref));

        // 2. Conversión a Valores Físicos (lo que se pide en bornes)
        if (this.refSide === 'Lado Primario') {
            this.V1_phys = this.V_in_ref;
            this.I1_phys = this.I_in_ref;
            this.V2_phys = this.V_out_ref.div(this.a);
            this.I2_phys = this.I_out_ref.mul(this.a);
            this.E1_phys = this.E_ref;
            this.E2_phys = this.E_ref.div(this.a);
        } else {
            this.V1_phys = this.V_in_ref.mul(this.a);
            this.I1_phys = this.I_in_ref.div(this.a);
            this.V2_phys = this.V_out_ref;
            this.I2_phys = this.I_out_ref;
            this.E1_phys = this.E_ref.mul(this.a);
            this.E2_phys = this.E_ref;
        }

        this.PF_in = Math.cos((this.V_in_ref.phase - this.I_in_ref.phase) * Math.PI / 180);
        this.VoltageReg = ((this.V_in_ref.magnitude - this.V_out_ref.magnitude) / this.V_out_ref.magnitude) * 100;
        this.P_out = this.V_out_ref.magnitude * this.I_out_ref.magnitude * pf;
        this.P_cu = (this.I_in_ref.magnitude ** 2) * (this.Req / 2) + (this.I_out_ref.magnitude ** 2) * (this.Req / 2);
        this.P_core = (this.E_ref.magnitude ** 2) * this.Gc;
        this.Efficiency = (this.P_out / (this.P_out + this.P_cu + this.P_core)) * 100;

        const P_cu_nom = ((this.refSide === 'Lado Primario' ? this.I1_nom : this.I2_nom) ** 2) * this.Req;
        this.k_max_eff = Math.sqrt(this.P_core / P_cu_nom);
        this.max_efficiency = ((this.S_nom * this.k_max_eff * pf) / ((this.S_nom * this.k_max_eff * pf) + 2 * this.P_core)) * 100;
    }
}