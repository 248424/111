const SoundMethods = {
    playBeepSound(frequency, duration, count, interval) {
        if (!this.audioContext) return;

        const playBeep = (index) => {
            if (index >= count) return;

            const now = this.audioContext.currentTime;

            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            filter.type = 'lowpass';
            filter.frequency.value = frequency * 2;

            osc1.type = 'sine';
            osc1.frequency.value = frequency;

            osc2.type = 'sine';
            osc2.frequency.value = frequency * 1.5;

            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(this.volume * 0.7, now + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + duration);
            osc2.stop(now + duration);

            this.currentSound = {
                timeout: setTimeout(() => playBeep(index + 1), interval)
            };
        };

        playBeep(0);
    },

    playChangeAlert() {
        if (!this.audioContext) return;

        const playSequence = () => {
            this.playBeepSound(400, 0.3, 2, 600);
            setTimeout(() => {
                this.playBeepSound(200, 0.1, 5, 150);
            }, 1800);
        };

        playSequence();
    },

    playSirenSound() {
        if (!this.audioContext) return;

        this.playRealisticSiren();
    },

    playRealisticSiren() {
        if (!this.audioContext) return;

        const startTime = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.6;

        const sirenPatterns = [
            { low: 440, high: 880, interval: 0.3 },
            { low: 500, high: 700, interval: 0.25 },
            { low: 400, high: 800, interval: 0.35 }
        ];

        const pattern = sirenPatterns[Math.floor(Math.random() * sirenPatterns.length)];

        const noiseBuffer = this.audioContext.createBuffer(1, 8192, this.audioContext.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 8192; i++) {
            noiseData[i] = (Math.random() * 2 - 1) * 0.3;
        }

        for (let i = 0; i < 15; i++) {
            const isHigh = i % 2 === 0;
            const freq = isHigh ? pattern.high : pattern.low;
            const time = startTime + i * pattern.interval;

            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            noise.buffer = noiseBuffer;

            filter.type = 'bandpass';
            filter.frequency.value = freq;
            filter.Q.value = 2;

            osc1.type = 'sawtooth';
            osc1.frequency.value = freq;

            osc2.type = 'square';
            osc2.frequency.value = freq * 1.5;

            osc1.connect(oscGain);
            osc2.connect(oscGain);
            noise.connect(filter);
            filter.connect(noiseGain);
            oscGain.connect(this.audioContext.destination);
            noiseGain.connect(this.audioContext.destination);

            const duration = pattern.interval * 0.9;
            oscGain.gain.setValueAtTime(0, time);
            oscGain.gain.linearRampToValueAtTime(baseVolume * 0.9, time + 0.01);
            oscGain.gain.linearRampToValueAtTime(baseVolume * 0.7, time + duration * 0.5);
            oscGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(baseVolume * 0.12, time + 0.01);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

            osc1.start(time);
            osc2.start(time);
            noise.start(time);
            osc1.stop(time + duration);
            osc2.stop(time + duration);
            noise.stop(time + duration);
        }
    },

    playMicrowaveSound() {
        if (!this.audioContext) return;

        const playDing = (time) => {
            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const osc3 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc1.type = 'sine';
            osc1.frequency.value = 800;

            osc2.type = 'sine';
            osc2.frequency.value = 1200;

            osc3.type = 'sine';
            osc3.frequency.value = 2000;

            osc1.connect(gainNode);
            osc2.connect(gainNode);
            osc3.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(this.volume * 0.5, time + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.6);

            osc1.start(time);
            osc2.start(time);
            osc3.start(time);
            osc1.stop(time + 0.6);
            osc2.stop(time + 0.6);
            osc3.stop(time + 0.6);
        };

        const now = this.audioContext.currentTime;
        for (let i = 0; i < 10; i++) {
            playDing(now + i * 0.6);
        }
    },

    playKettleSound() {
        if (!this.audioContext) return;

        const playWhistle = (time) => {
            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < 4096; i++) {
                output[i] = Math.random() * 2 - 1;
            }
            noise.buffer = noiseBuffer;

            filter.type = 'bandpass';
            filter.frequency.value = 2000;
            filter.Q.value = 10;

            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(1800, time);
            osc1.frequency.linearRampToValueAtTime(2400, time + 0.1);
            osc1.frequency.linearRampToValueAtTime(1600, time + 0.2);
            osc1.frequency.linearRampToValueAtTime(2200, time + 0.3);

            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(3600, time);
            osc2.frequency.linearRampToValueAtTime(4800, time + 0.3);

            noise.connect(filter);
            filter.connect(noiseGain);
            osc1.connect(oscGain);
            osc2.connect(oscGain);
            noiseGain.connect(this.audioContext.destination);
            oscGain.connect(this.audioContext.destination);

            oscGain.gain.setValueAtTime(0, time);
            oscGain.gain.linearRampToValueAtTime(this.volume * 0.4, time + 0.02);
            oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(this.volume * 0.1, time + 0.02);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

            osc1.start(time);
            osc2.start(time);
            noise.start(time);
            osc1.stop(time + 0.3);
            osc2.stop(time + 0.3);
            noise.stop(time + 0.3);
        };

        for (let i = 0; i < 8; i++) {
            playWhistle(this.audioContext.currentTime + i * 0.25);
        }
    },

    playSmokeAlarmSound() {
        if (!this.audioContext) return;

        const duration = 5;
        const interval = 0.12;
        const baseVolume = this.volume * 0.5;

        for (let i = 0; i < duration / interval; i++) {
            const time = this.audioContext.currentTime + i * interval;

            const osc = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let j = 0; j < 4096; j++) {
                output[j] = Math.random() * 2 - 1;
            }
            noise.buffer = noiseBuffer;

            filter.type = 'highpass';
            filter.frequency.value = 2000;

            osc.type = 'square';
            osc.frequency.value = 3000;

            osc.connect(oscGain);
            noise.connect(filter);
            filter.connect(noiseGain);
            oscGain.connect(this.audioContext.destination);
            noiseGain.connect(this.audioContext.destination);

            oscGain.gain.setValueAtTime(baseVolume * 0.8, time);
            oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);

            noiseGain.gain.setValueAtTime(baseVolume * 0.3, time);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);

            osc.start(time);
            noise.start(time);
            osc.stop(time + 0.08);
            noise.stop(time + 0.08);
        }
    },

    playGasAlarmSound() {
        if (!this.audioContext) return;

        const startTime = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        const stages = [
            { freqStart: 500, freqEnd: 800, duration: 1.5, volume: 0.5 },
            { freqStart: 600, freqEnd: 1000, duration: 1.2, volume: 0.7 },
            { freqStart: 700, freqEnd: 1200, duration: 1, volume: 0.85 },
            { freqStart: 800, freqEnd: 1500, duration: 0.8, volume: 1 }
        ];

        let currentTime = startTime;
        stages.forEach((stage, stageIndex) => {
            for (let pulse = 0; pulse < 3; pulse++) {
                const pulseTime = currentTime + pulse * 0.2;

                const osc = this.audioContext.createOscillator();
                const noise = this.audioContext.createBufferSource();
                const noiseGain = this.audioContext.createGain();
                const oscGain = this.audioContext.createGain();
                const filter = this.audioContext.createBiquadFilter();

                const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
                const output = noiseBuffer.getChannelData(0);
                for (let i = 0; i < 4096; i++) {
                    output[i] = Math.random() * 2 - 1;
                }
                noise.buffer = noiseBuffer;

                filter.type = 'bandpass';
                filter.frequency.value = stage.freqStart + (stage.freqEnd - stage.freqStart) / 2;
                filter.Q.value = 3;

                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(stage.freqStart, pulseTime);
                osc.frequency.linearRampToValueAtTime(stage.freqEnd, pulseTime + 0.15);

                osc.connect(oscGain);
                noise.connect(filter);
                filter.connect(noiseGain);
                oscGain.connect(this.audioContext.destination);
                noiseGain.connect(this.audioContext.destination);

                const vol = baseVolume * stage.volume;
                oscGain.gain.setValueAtTime(0, pulseTime);
                oscGain.gain.linearRampToValueAtTime(vol * 0.8, pulseTime + 0.02);
                oscGain.gain.exponentialRampToValueAtTime(0.01, pulseTime + 0.15);

                noiseGain.gain.setValueAtTime(0, pulseTime);
                noiseGain.gain.linearRampToValueAtTime(vol * 0.2, pulseTime + 0.02);
                noiseGain.gain.exponentialRampToValueAtTime(0.01, pulseTime + 0.15);

                osc.start(pulseTime);
                noise.start(pulseTime);
                osc.stop(pulseTime + 0.15);
                noise.stop(pulseTime + 0.15);
            }
            currentTime += stage.duration;
        });
    },

    playSubwayBeepSound() {
        if (!this.audioContext) return;

        const playBeepPattern = (freq, pattern, gap) => {
            pattern.forEach((duration, index) => {
                if (duration > 0) {
                    const time = this.audioContext.currentTime + index * (gap + 0.05);

                    const osc1 = this.audioContext.createOscillator();
                    const osc2 = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();

                    osc1.type = 'sine';
                    osc1.frequency.value = freq;

                    osc2.type = 'sine';
                    osc2.frequency.value = freq * 2;

                    osc1.connect(gainNode);
                    osc2.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);

                    gainNode.gain.setValueAtTime(this.volume * 0.6, time);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, time + duration);

                    osc1.start(time);
                    osc2.start(time);
                    osc1.stop(time + duration);
                    osc2.stop(time + duration);
                }
            });
        };

        setTimeout(() => {
            this.speak('开门提示');
            playBeepPattern(800, [0.1, 0.1, 0.1, 0.1, 0.3], 0.05);
        }, 500);

        setTimeout(() => {
            this.speak('关门提示');
            playBeepPattern(600, [0.2, 0.1, 0.2, 0.1, 0.1, 0.1, 0.05, 0.05, 0.05], 0.05);
        }, 2000);

        setTimeout(() => {
            this.speak('禁止警告');
            playBeepPattern(500, [0.1, 0.1, 0.1, 0.1, 0.1, 0.1], 0.05);
        }, 4000);
    },

    playSubwayCloseSound() {
        if (!this.audioContext) return;

        const startTime = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        const slowBeeps = () => {
            for (let i = 0; i < 3; i++) {
                const time = startTime + i * 0.8;
                const osc = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();

                osc.type = 'sine';
                osc.frequency.value = 600;

                osc.connect(gainNode);
                gainNode.connect(this.audioContext.destination);

                gainNode.gain.setValueAtTime(baseVolume * 0.7, time);
                gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

                osc.start(time);
                osc.stop(time + 0.2);
            }
        };

        const fastBeeps = () => {
            setTimeout(() => {
                for (let i = 0; i < 5; i++) {
                    const time = this.audioContext.currentTime + i * 0.15;
                    const osc = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();

                    osc.type = 'sine';
                    osc.frequency.value = 800;

                    osc.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);

                    gainNode.gain.setValueAtTime(baseVolume, time);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

                    osc.start(time);
                    osc.stop(time + 0.1);
                }
            }, 2500);
        };

        slowBeeps();
        fastBeeps();
    },

    playMotorSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'bandpass';
        filter.frequency.value = 400;
        filter.Q.value = 2;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.3, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playWindSound() {
        if (!this.audioContext) return;

        const duration = 5;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.value = 2000;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.2, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playCrowdQuietSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.value = 3000;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.15, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playCrowdMediumSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'bandpass';
        filter.frequency.value = 1500;
        filter.Q.value = 1;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.3, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playCrowdLoudSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        noise.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.5, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playCrowdSound() {
        if (!this.audioContext) return;

        setTimeout(() => {
            this.speak('安静空旷的环境');
            this.playCrowdQuietSound();
        }, 500);

        setTimeout(() => {
            this.speak('拥挤排队，窃窃私语');
            this.playCrowdMediumSound();
        }, 3000);

        setTimeout(() => {
            this.speak('人流高峰，嘈杂喧闹');
            this.playCrowdLoudSound();
        }, 5500);
    },

    playRiceCookerSound() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        for (let i = 0; i < 3; i++) {
            const time = now + i * 0.5;
            
            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc1.type = 'sine';
            osc1.frequency.value = 600 + i * 200;

            osc2.type = 'sine';
            osc2.frequency.value = (600 + i * 200) * 1.5;

            osc1.connect(gainNode);
            osc2.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.4);

            osc1.start(time);
            osc2.start(time);
            osc1.stop(time + 0.4);
            osc2.stop(time + 0.4);
        }
    },

    playOvenBuzzer() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        for (let i = 0; i < 4; i++) {
            const time = now + i * 0.3;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'square';
            osc.frequency.value = 800;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(baseVolume, time);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

            osc.start(time);
            osc.stop(time + 0.2);
        }
    },

    playDishwasherSound() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        const pattern = [0.2, 0.15, 0.2, 0.15, 0.3];
        
        pattern.forEach((duration, i) => {
            const time = now + i * 0.4;
            
            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc1.type = 'sine';
            osc1.frequency.value = 700;

            osc2.type = 'sine';
            osc2.frequency.value = 1400;

            osc1.connect(gainNode);
            osc2.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + duration);

            osc1.start(time);
            osc2.start(time);
            osc1.stop(time + duration);
            osc2.stop(time + duration);
        });
    },

    playWashingMachineSound() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        for (let i = 0; i < 5; i++) {
            const time = now + i * 0.35;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'sine';
            osc.frequency.value = 500 + (i % 2) * 300;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.03);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.25);

            osc.start(time);
            osc.stop(time + 0.25);
        }
    },

    playRefrigeratorSound() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.3;

        for (let i = 0; i < 3; i++) {
            const time = now + i * 2;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'sine';
            osc.frequency.value = 300;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.1);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.8);

            osc.start(time);
            osc.stop(time + 0.8);
        }
    },

    playAirConditionerSound() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.3;

        const osc = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        osc.type = 'sine';
        osc.frequency.value = 800;

        osc.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(baseVolume, now + 0.05);
        gainNode.gain.setValueAtTime(baseVolume, now + 0.3);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

        osc.start(now);
        osc.stop(now + 0.6);
    },

    playTelephoneRing() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        for (let i = 0; i < 4; i++) {
            const ringStart = now + i * 1.5;
            
            for (let j = 0; j < 2; j++) {
                const time = ringStart + j * 0.3;
                
                const osc1 = this.audioContext.createOscillator();
                const osc2 = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();

                osc1.type = 'sine';
                osc1.frequency.value = 440;

                osc2.type = 'sine';
                osc2.frequency.value = 880;

                osc1.connect(gainNode);
                osc2.connect(gainNode);
                gainNode.connect(this.audioContext.destination);

                gainNode.gain.setValueAtTime(0, time);
                gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.02);
                gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.25);

                osc1.start(time);
                osc2.start(time);
                osc1.stop(time + 0.25);
                osc2.stop(time + 0.25);
            }
        }
    },

    playBusHorn() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.6;

        const osc = this.audioContext.createOscillator();
        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const oscGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.value = 200;

        osc.type = 'sawtooth';
        osc.frequency.value = 150;

        osc.connect(oscGain);
        noise.connect(filter);
        filter.connect(noiseGain);
        oscGain.connect(this.audioContext.destination);
        noiseGain.connect(this.audioContext.destination);

        oscGain.gain.setValueAtTime(0, now);
        oscGain.gain.linearRampToValueAtTime(baseVolume, now + 0.02);
        oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        noiseGain.gain.setValueAtTime(0, now);
        noiseGain.gain.linearRampToValueAtTime(baseVolume * 0.3, now + 0.02);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        osc.start(now);
        noise.start(now);
        osc.stop(now + 0.4);
        noise.stop(now + 0.4);
    },

    playBicycleBell() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        for (let i = 0; i < 5; i++) {
            const time = now + i * 0.15;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'sine';
            osc.frequency.value = 800 + i * 200;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

            osc.start(time);
            osc.stop(time + 0.12);
        }
    },

    playMotorcycleHorn() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.7;

        for (let i = 0; i < 3; i++) {
            const time = now + i * 0.2;
            
            const osc = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();

            const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let j = 0; j < 4096; j++) {
                output[j] = Math.random() * 2 - 1;
            }
            noise.buffer = noiseBuffer;

            osc.type = 'sawtooth';
            osc.frequency.value = 400;

            osc.connect(oscGain);
            noise.connect(noiseGain);
            oscGain.connect(this.audioContext.destination);
            noiseGain.connect(this.audioContext.destination);

            oscGain.gain.setValueAtTime(0, time);
            oscGain.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(baseVolume * 0.2, time + 0.01);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

            osc.start(time);
            noise.start(time);
            osc.stop(time + 0.15);
            noise.stop(time + 0.15);
        }
    },

    playFireTruckHorn() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.7;

        for (let i = 0; i < 4; i++) {
            const time = now + i * 0.4;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'sawtooth';
            osc.frequency.value = 100 + (i % 2) * 50;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

            osc.start(time);
            osc.stop(time + 0.3);
        }
    },

    playAmbulanceSound() {
        if (!this.audioContext) return;

        const startTime = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.6;

        for (let i = 0; i < 12; i++) {
            const isHigh = i % 2 === 0;
            const freq = isHigh ? 900 : 600;
            const time = startTime + i * 0.25;

            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            const noiseBuffer = this.audioContext.createBuffer(1, 8192, this.audioContext.sampleRate);
            const noiseData = noiseBuffer.getChannelData(0);
            for (let j = 0; j < 8192; j++) {
                noiseData[j] = (Math.random() * 2 - 1) * 0.2;
            }
            noise.buffer = noiseBuffer;

            filter.type = 'bandpass';
            filter.frequency.value = freq;
            filter.Q.value = 3;

            osc1.type = 'sine';
            osc1.frequency.value = freq;

            osc2.type = 'sine';
            osc2.frequency.value = freq * 2;

            osc1.connect(oscGain);
            osc2.connect(oscGain);
            noise.connect(filter);
            filter.connect(noiseGain);
            oscGain.connect(this.audioContext.destination);
            noiseGain.connect(this.audioContext.destination);

            const duration = 0.22;
            oscGain.gain.setValueAtTime(0, time);
            oscGain.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            oscGain.gain.exponentialRampToValueAtTime(0.01, time + duration);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(baseVolume * 0.1, time + 0.01);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + duration);

            osc1.start(time);
            osc2.start(time);
            noise.start(time);
            osc1.stop(time + duration);
            osc2.stop(time + duration);
            noise.stop(time + duration);
        }
    },

    playFireSirenSound() {
        if (!this.audioContext) return;

        const startTime = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.6;

        for (let i = 0; i < 10; i++) {
            const time = startTime + i * 0.5;

            const osc = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            const noiseBuffer = this.audioContext.createBuffer(1, 8192, this.audioContext.sampleRate);
            const noiseData = noiseBuffer.getChannelData(0);
            for (let j = 0; j < 8192; j++) {
                noiseData[j] = (Math.random() * 2 - 1) * 0.25;
            }
            noise.buffer = noiseBuffer;

            filter.type = 'lowpass';
            filter.frequency.value = 400;

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, time);
            osc.frequency.linearRampToValueAtTime(400, time + 0.25);
            osc.frequency.linearRampToValueAtTime(200, time + 0.5);

            osc.connect(oscGain);
            noise.connect(filter);
            filter.connect(noiseGain);
            oscGain.connect(this.audioContext.destination);
            noiseGain.connect(this.audioContext.destination);

            oscGain.gain.setValueAtTime(0, time);
            oscGain.gain.linearRampToValueAtTime(baseVolume * 0.9, time + 0.02);
            oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.48);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(baseVolume * 0.15, time + 0.02);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.48);

            osc.start(time);
            noise.start(time);
            osc.stop(time + 0.48);
            noise.stop(time + 0.48);
        }
    },

    playCarHorn() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.6;

        for (let i = 0; i < 2; i++) {
            const time = now + i * 0.4;
            
            const osc = this.audioContext.createOscillator();
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const oscGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let j = 0; j < 4096; j++) {
                output[j] = Math.random() * 2 - 1;
            }
            noise.buffer = noiseBuffer;

            filter.type = 'bandpass';
            filter.frequency.value = 300;
            filter.Q.value = 2;

            osc.type = 'square';
            osc.frequency.value = 400;

            osc.connect(oscGain);
            noise.connect(filter);
            filter.connect(noiseGain);
            oscGain.connect(this.audioContext.destination);
            noiseGain.connect(this.audioContext.destination);

            oscGain.gain.setValueAtTime(0, time);
            oscGain.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(baseVolume * 0.2, time + 0.01);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

            osc.start(time);
            noise.start(time);
            osc.stop(time + 0.3);
            noise.stop(time + 0.3);
        }
    },

    playElevatorDing() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        const osc1 = this.audioContext.createOscillator();
        const osc2 = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        osc1.type = 'sine';
        osc1.frequency.value = 800;

        osc2.type = 'sine';
        osc2.frequency.value = 1200;

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(baseVolume, now + 0.02);
        gainNode.gain.setValueAtTime(baseVolume, now + 0.3);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.5);
        osc2.stop(now + 0.5);
    },

    playEscalatorSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'bandpass';
        filter.frequency.value = 800;
        filter.Q.value = 1;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.2, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playCrosswalkSignal() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        for (let i = 0; i < 8; i++) {
            const time = now + i * 0.25;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'sine';
            osc.frequency.value = 600;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

            osc.start(time);
            osc.stop(time + 0.15);
        }
    },

    playTicketMachineSound() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        const pattern = [0.15, 0.1, 0.2, 0.1, 0.25];
        
        pattern.forEach((duration, i) => {
            const time = now + i * 0.3;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'square';
            osc.frequency.value = 600 + i * 100;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + duration);

            osc.start(time);
            osc.stop(time + duration);
        });
    },

    playDoorBell() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        for (let i = 0; i < 3; i++) {
            const time = now + i * 0.4;
            
            const osc1 = this.audioContext.createOscillator();
            const osc2 = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc1.type = 'sine';
            osc1.frequency.value = 400;

            osc2.type = 'sine';
            osc2.frequency.value = 800;

            osc1.connect(gainNode);
            osc2.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

            osc1.start(time);
            osc2.start(time);
            osc1.stop(time + 0.3);
            osc2.stop(time + 0.3);
        }
    },

    playDoorKnock() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.5;

        for (let i = 0; i < 3; i++) {
            const time = now + i * 0.5;
            
            const noise = this.audioContext.createBufferSource();
            const noiseGain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let j = 0; j < 4096; j++) {
                output[j] = Math.random() * 2 - 1;
            }
            noise.buffer = noiseBuffer;

            filter.type = 'bandpass';
            filter.frequency.value = 300;
            filter.Q.value = 2;

            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.audioContext.destination);

            noiseGain.gain.setValueAtTime(0, time);
            noiseGain.gain.linearRampToValueAtTime(baseVolume, time + 0.01);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

            noise.start(time);
            noise.stop(time + 0.15);
        }
    },

    playSubwayAnnounce() {
        if (!this.audioContext) return;
        this.speak('下一站，人民广场。请准备从左侧车门下车。');
    },

    playBusAnnounce() {
        if (!this.audioContext) return;
        this.speak('车辆进站，请排队等候。上车请刷卡或投币。');
    },

    playTrainArrival() {
        if (!this.audioContext) return;

        const now = this.audioContext.currentTime;
        const baseVolume = this.volume * 0.4;

        for (let i = 0; i < 3; i++) {
            const time = now + i * 0.3;
            
            const osc = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            osc.type = 'sine';
            osc.frequency.value = 500;

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(baseVolume, time + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

            osc.start(time);
            osc.stop(time + 0.2);
        }

        setTimeout(() => {
            this.speak('列车即将进站，请站在安全线内等候。');
        }, 500);
    },

    playEmptyHallSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.value = 1000;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.08, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playBusyRestaurantSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        filter.Q.value = 0.5;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.35, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    },

    playShoppingMallSound() {
        if (!this.audioContext) return;

        const duration = 4;
        const startTime = this.audioContext.currentTime;

        const noise = this.audioContext.createBufferSource();
        const noiseGain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        const noiseBuffer = this.audioContext.createBuffer(1, 4096, this.audioContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < 4096; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        noise.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.value = 4000;

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.audioContext.destination);

        noiseGain.gain.setValueAtTime(this.volume * 0.25, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        noise.start(startTime);
        noise.stop(startTime + duration);
    }
};

if (typeof window !== 'undefined') {
    window.SoundMethods = SoundMethods;
}
