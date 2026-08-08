class Complex {
    constructor(re, im = 0) {
        this.re = re;
        this.im = im;
    }

    static fromPolar(mag, deg) {
        const rad = deg * Math.PI / 180;
        return new Complex(mag * Math.cos(rad), mag * Math.sin(rad));
    }

    get magnitude() { return Math.sqrt(this.re ** 2 + this.im ** 2); }
    get phase() { return Math.atan2(this.im, this.re) * 180 / Math.PI; }

    add(other) { return new Complex(this.re + other.re, this.im + other.im); }
    sub(other) { return new Complex(this.re - other.re, this.im - other.im); }
    mul(other) {
        if (typeof other === 'number') return new Complex(this.re * other, this.im * other);
        return new Complex(this.re * other.re - this.im * other.im, this.re * other.im + this.im * other.re);
    }
    div(other) {
        const den = other.re ** 2 + other.im ** 2;
        return new Complex((this.re * other.re + this.im * other.im) / den, (this.im * other.re - this.re * other.im) / den);
    }

    // Formato MATLAB: real + j imag | mag ∠ ang°
    formatMatlab(p = 4) {
        const rect = `${this.re.toFixed(p)} + j${this.im.toFixed(p)}`;
        const pol = `${this.magnitude.toFixed(p)} ∠ ${this.phase.toFixed(2)}°`;
        return `${rect} | ${pol}`;
    }
}