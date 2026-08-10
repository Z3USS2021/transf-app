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
    }

    processSC(Vsc, Isc, Psc, side) {
        this.sideSC = side;
        this.Vsc_test = Vsc; this.Isc_test = Isc; this.Psc_test = Psc;
        this.Zsc_test = Vsc / Isc;
        this.Rsc_test = Psc / (Isc ** 2);
        this.Xsc_test = Math.sqrt(Math.abs(this.Zsc_test ** 2 - this.Rsc_test ** 2));
    }

    processOC(Voc, Ioc, Poc, side) {
        this.sideOC = side;
        this.Voc_test = Voc; this.Ioc_test = Ioc; this.Poc_test = Poc;
        this.Gc_test = Poc / (Voc ** 2);
        this.Bm_test = Math.sqrt(Math.abs((Ioc / Voc) ** 2 - this.Gc_test ** 2));
    }

    calculateFinalParameters(targetSide) {
        this.refSide = targetSide;
        const isV1High = this.V1_nom > this.V2_nom;
        const sideSC_isV1 = (this.sideSC === 'Alta Tensión' && isV1High) || (this.sideSC === 'Baja Tensión' && !isV1High);
        const target_isV1 = targetSide === 'Lado Primario';

        // Req y Xeq referidos
        if (sideSC_isV1 === target_isV1) {
            this.Req = this.Rsc_test; this.Xeq = this.Xsc_test;
        } else {
            const factor = target_isV1 ? (this.a ** 2) : (1 / (this.a ** 2));
            this.Req = this.Rsc_test * factor; this.Xeq = this.Xsc_test * factor;
        }

        // Gc y Bm referidos
        const sideOC_isV1 = (this.sideOC === 'Alta Tensión' && isV1High) || (this.sideOC === 'Baja Tensión' && !isV1High);
        if (sideOC_isV1 === target_isV1) {
            this.Gc = this.Gc_test; this.Bm = this.Bm_test;
        } else {
            const factor = target_isV1 ? (1 / (this.a ** 2)) : (this.a ** 2);
            this.Gc = this.Gc_test * factor; this.Bm = this.Bm_test * factor;
        }

        // Impedancias físicas
        if (target_isV1) {
            this.R1_phys = this.Req / 2; this.X1_phys = this.Xeq / 2;
            this.R2_phys = (this.Req / 2) / (this.a ** 2); this.X2_phys = (this.Xeq / 2) / (this.a ** 2);
        } else {
            this.R1_phys = (this.Req / 2) * (this.a ** 2); this.X1_phys = (this.Xeq / 2) * (this.a ** 2);
            this.R2_phys = this.Req / 2; this.X2_phys = this.Xeq / 2;
        }
    }

    solveFullCircuit(percent, pf, type) {
        this.loadPercent = percent / 100;
        const V_out_ref_mag = (this.refSide === 'Lado Primario') ? this.V1_nom : this.V2_nom;
        const I_nom_ref = (this.refSide === 'Lado Primario') ? this.I1_nom : this.I2_nom;
        
        const phi = Math.acos(pf) * 180 / Math.PI;
        let theta_i = (type.includes('Atraso')) ? -phi : (type.includes('Adelanto') ? phi : 0);

        this.V_out_ref = new Complex(V_out_ref_mag, 0);
        this.I_out_ref = Complex.fromPolar(I_nom_ref * this.loadPercent, theta_i);

        const Z_branch = new Complex(this.Req / 2, this.Xeq / 2);
        this.dV2 = this.I_out_ref.mul(Z_branch);
        this.E_ref = this.V_out_ref.add(this.dV2);

        this.I_fe = new Complex(this.E_ref.re * this.Gc, this.E_ref.im * this.Gc);
        this.I_mag = new Complex(this.E_ref.im * this.Bm, -this.E_ref.re * this.Bm);
        this.I_0 = this.I_fe.add(this.I_mag);
        this.I_in_ref = this.I_out_ref.add(this.I_0);
        this.dV1 = this.I_in_ref.mul(Z_branch);
        this.V_in_ref = this.E_ref.add(this.dV1);

        // --- CÁLCULO DE EFICIENCIA SEGÚN PDF (ESTÁNDAR) ---
        // 1. Potencia de salida
        this.P_out = this.S_nom * this.loadPercent * pf;

        // 2. Pérdidas en el núcleo (Fijas según ensayo OC: P_fe = Poc)
        this.P_core_loss = this.Poc_test;

        // 3. Pérdidas en el cobre (Variables: P_cu = k^2 * Psc_nominal)
        // Primero calculamos Psc a corriente nominal si el ensayo no fue nominal
        const Psc_nominal = this.Psc_test * Math.pow((this.refSide === 'Lado Primario' ? this.I1_nom : this.I2_nom) / this.Isc_test, 2);
        this.P_cu_loss = Math.pow(this.loadPercent, 2) * Psc_nominal;

        // 4. Eficiencia
        this.Efficiency = (this.P_out / (this.P_out + this.P_core_loss + this.P_cu_loss)) * 100;

        // Eficiencia Máxima (Cuando P_cu = P_fe)
        this.k_max_eff = Math.sqrt(this.P_core_loss / Psc_nominal);
        const P_out_max = this.S_nom * this.k_max_eff * pf;
        this.max_efficiency = (P_out_max / (P_out_max + 2 * this.P_core_loss)) * 100;

        // Valores físicos para la tabla
        if (this.refSide === 'Lado Primario') {
            this.V1_phys = this.V_in_ref; this.I1_phys = this.I_in_ref;
            this.V2_phys = this.V_out_ref.div(this.a); this.I2_phys = this.I_out_ref.mul(this.a);
            this.E1_phys = this.E_ref; this.E2_phys = this.E_ref.div(this.a);
        } else {
            this.V1_phys = this.V_in_ref.mul(this.a); this.I1_phys = this.I_in_ref.div(this.a);
            this.V2_phys = this.V_out_ref; this.I2_phys = this.I_out_ref;
            this.E1_phys = this.E_ref.mul(this.a); this.E2_phys = this.E_ref;
        }
        this.PF_in = Math.cos((this.V_in_ref.phase - this.I_in_ref.phase) * Math.PI / 180);
        this.VoltageReg = ((this.V_in_ref.magnitude - this.V_out_ref.magnitude) / this.V_out_ref.magnitude) * 100;
    }
}