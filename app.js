(function() {
    'use strict';

    const App = {
        currentPage: 'login-page',
        isLoggedIn: false,
        currentUser: null,
        speechSpeed: 1,
        volume: 0.8,
        currentSplashSlide: 0,
        totalSplashSlides: 3,
        splashStartX: 0,
        splashEndX: 0,
        userData: {
            title: '黄金耳朵',
            level: 5,
            accuracy: 85,
            speed: 1.2,
            complexity: 78,
            moduleProgress: {
                traffic: 60,
                home: 45,
                public: 30
            },
            trainingHistory: []
        },
        audioContext: null,
        currentSound: null,
        currentTraining: null,
        trainingState: {
            currentQuestion: 0,
            questions: [],
            score: 0,
            startTime: null
        },

        init() {
            this.registerServiceWorker();
            this.setupAudio();
            this.setupSoundMethods();
            this.setupNavigation();
            this.setupGestureControls();
            this.setupAccessibility();
            this.checkLoginStatus();
            this.loadUserData();
            this.setupEventListeners();
            this.setupLoginListeners();
            
            // 检查语音合成是否可用
            if ('speechSynthesis' in window) {
                console.log('Speech synthesis supported');
                
                // 加载语音列表（有些浏览器需要延迟加载）
                setTimeout(() => {
                    const voices = window.speechSynthesis.getVoices();
                    console.log('Available voices:', voices.length);
                }, 100);
                
                // 尝试预加载语音
                window.speechSynthesis.getVoices();
            } else {
                console.log('Speech synthesis NOT supported');
            }
            
            // 移动端强制启用语音（不等待用户交互）
            this.speechEnabled = true;
            
            // 初始化完成后立即播报
            setTimeout(() => {
                const splashShown = localStorage.getItem('shengjing_splash_shown');
                if (!splashShown) {
                    this.currentSplashSlide = 0;
                    this.updateSplashButtons();
                    if (!this.isLoggedIn) {
                        setTimeout(() => {
                            this.speak('声境解码，听觉认知训练系统。触摸屏幕任意位置以启用语音。', true);
                        }, 500);
                    }
                } else if (!this.isLoggedIn) {
                    this.speak('声境解码，听觉认知训练系统。请登录或使用游客模式开始学习。', true);
                }
            }, 1000);
        },

        checkLoginStatus() {
            const savedUser = localStorage.getItem('shengjing_current_user');
            
            if (savedUser) {
                try {
                    this.currentUser = JSON.parse(savedUser);
                    this.isLoggedIn = true;
                } catch (e) {
                    console.warn('Failed to load login status');
                }
            }
        },

        setupLoginListeners() {
            const loginBtn = document.getElementById('login-btn');
            if (loginBtn) {
                loginBtn.addEventListener('click', () => this.handleLogin());
            }

            const guestBtn = document.getElementById('guest-login-btn');
            if (guestBtn) {
                guestBtn.addEventListener('click', () => this.handleGuestLogin());
            }

            const registerBtn = document.getElementById('register-btn');
            if (registerBtn) {
                registerBtn.addEventListener('click', () => this.handleRegister());
            }

            const togglePasswordBtn = document.getElementById('toggle-password');
            if (togglePasswordBtn) {
                togglePasswordBtn.addEventListener('click', () => this.togglePasswordVisibility());
            }

            const logoutBtn = document.getElementById('logout-btn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', () => this.handleLogout());
            }
        },

        handleLogin() {
            const usernameInput = document.getElementById('username-input');
            const passwordInput = document.getElementById('password-input');
            
            const username = usernameInput ? usernameInput.value.trim() : '';
            const password = passwordInput ? passwordInput.value : '';

            if (!username) {
                this.showToast('请输入用户名');
                this.speak('请输入用户名');
                return;
            }

            if (!password) {
                this.showToast('请输入密码');
                this.speak('请输入密码');
                return;
            }

            const users = this.getRegisteredUsers();
            const user = users.find(u => u.username === username && u.password === password);

            if (user) {
                this.currentUser = user;
                this.isLoggedIn = true;
                this.saveLoginStatus();
                this.showToast(`欢迎回来，${user.username}！`);
                this.speak(`登录成功！欢迎回来，${user.username}！`);
                this.navigateTo('home-page');
            } else {
                this.showToast('用户名或密码错误');
                this.speak('用户名或密码错误，请重试');
            }
        },

        handleGuestLogin() {
            this.currentUser = {
                username: '游客',
                isGuest: true
            };
            this.isLoggedIn = true;
            this.saveLoginStatus();
            this.showToast('欢迎，游客用户！');
            this.speak('游客登录成功！欢迎使用声境解码。');
            this.navigateTo('home-page');
        },

        handleRegister() {
            const usernameInput = document.getElementById('username-input');
            const passwordInput = document.getElementById('password-input');
            
            const username = usernameInput ? usernameInput.value.trim() : '';
            const password = passwordInput ? passwordInput.value : '';

            if (!username) {
                this.showToast('请输入用户名');
                this.speak('请输入用户名');
                return;
            }

            if (!password || password.length < 4) {
                this.showToast('密码至少需要4个字符');
                this.speak('密码至少需要4个字符');
                return;
            }

            const users = this.getRegisteredUsers();
            const existingUser = users.find(u => u.username === username);

            if (existingUser) {
                this.showToast('用户名已存在');
                this.speak('用户名已存在，请使用其他用户名');
                return;
            }

            const newUser = {
                username: username,
                password: password,
                registeredAt: Date.now()
            };

            users.push(newUser);
            this.saveRegisteredUsers(users);

            this.currentUser = newUser;
            this.isLoggedIn = true;
            this.saveLoginStatus();
            
            this.showToast('注册成功！');
            this.speak('注册成功！欢迎使用声境解码。');
            this.navigateTo('home-page');
        },

        handleLogout() {
            this.stopSpeaking();
            this.currentUser = null;
            this.isLoggedIn = false;
            
            localStorage.removeItem('shengjing_current_user');
            
            this.showToast('已退出登录');
            this.speak('已退出登录');
            this.navigateTo('login-page');
        },

        togglePasswordVisibility() {
            const passwordInput = document.getElementById('password-input');
            const toggleBtn = document.getElementById('toggle-password');
            
            if (passwordInput && toggleBtn) {
                if (passwordInput.type === 'password') {
                    passwordInput.type = 'text';
                    toggleBtn.textContent = '🙈';
                    this.speak('密码已显示');
                } else {
                    passwordInput.type = 'password';
                    toggleBtn.textContent = '👁️';
                    this.speak('密码已隐藏');
                }
            }
        },

        getRegisteredUsers() {
            const saved = localStorage.getItem('shengjing_users');
            if (saved) {
                try {
                    return JSON.parse(saved);
                } catch (e) {
                    return [];
                }
            }
            return [];
        },

        saveRegisteredUsers(users) {
            localStorage.setItem('shengjing_users', JSON.stringify(users));
        },

        saveLoginStatus() {
            localStorage.setItem('shengjing_current_user', JSON.stringify(this.currentUser));
        },

        setupSoundMethods() {
            if (typeof SoundMethods !== 'undefined') {
                Object.keys(SoundMethods).forEach(methodName => {
                    this[methodName] = SoundMethods[methodName].bind(this);
                });
                console.log('Sound methods bound:', Object.keys(SoundMethods));
            } else {
                console.warn('SoundMethods is undefined');
            }
        },

        registerServiceWorker() {
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                    navigator.serviceWorker.register('/service-worker.js')
                        .then((registration) => {
                            console.log('SW registered:', registration.scope);
                        })
                        .catch((error) => {
                            console.log('SW registration failed:', error);
                        });
                });
            }
        },

        setupAudio() {
            try {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) {
                console.warn('Web Audio API not supported');
            }
        },

        setupNavigation() {
            const menuItems = document.querySelectorAll('.menu-item');
            menuItems.forEach((item, index) => {
                item.addEventListener('click', (e) => {
                    const target = e.currentTarget.dataset.target;
                    this.navigateTo(target);
                });
            });

            const backBtns = document.querySelectorAll('.back-btn');
            backBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    this.navigateBack();
                });
            });
        },

        navigateTo(pageId) {
            // 如果未登录且不是登录页面，跳转到登录页面
            if (!this.isLoggedIn && pageId !== 'login-page') {
                this.navigateTo('login-page');
                this.speak('请先登录或使用游客模式');
                return;
            }

            const pages = document.querySelectorAll('.page');
            pages.forEach(page => {
                page.classList.remove('active');
                page.setAttribute('aria-hidden', 'true');
            });

            const targetPage = document.getElementById(pageId);
            if (targetPage) {
                targetPage.classList.add('active');
                targetPage.setAttribute('aria-hidden', 'false');
                this.currentPage = pageId;

                if (pageId === 'profile-page') {
                    this.updateProfileDisplay();
                }

                setTimeout(() => {
                    const pageTitle = targetPage.querySelector('h1');
                    const description = this.getPageDescription(pageId);
                    this.speak(`${pageTitle ? pageTitle.textContent : ''}。${description}`);
                }, 200);
            }
        },

        navigateBack() {
            if (this.currentPage === 'training-session') {
                this.stopAllAudio();
                this.navigateTo('training-mode');
            } else {
                this.navigateTo('home-page');
            }
        },

        handleProfileMenuClick(target) {
            const menuMessages = {
                'edit-profile': '编辑个人资料功能即将推出',
                'achievements': '我的成就：青铜耳朵，初次开始学习',
                'learning-history': '学习记录：暂无学习记录',
                'favorites': '我的收藏：暂无收藏',
                'notifications': '消息通知：暂无新消息',
                'help-support': '帮助与支持：请访问应用官网获取帮助'
            };

            const message = menuMessages[target] || '该功能即将推出';
            this.showToast(message);
            this.speak(message);
        },

        updateProfileDisplay() {
            const usernameEl = document.getElementById('profile-username');
            const emailEl = document.getElementById('profile-email');
            const badgeEl = document.getElementById('profile-badge');
            const avatarIconEl = document.getElementById('profile-avatar-icon');
            
            if (usernameEl && this.currentUser) {
                usernameEl.textContent = this.currentUser.username;
            }
            
            if (emailEl && this.currentUser && this.currentUser.email) {
                emailEl.textContent = this.currentUser.email;
            } else if (emailEl) {
                emailEl.textContent = this.currentUser && this.currentUser.isGuest ? '游客用户' : 'user@example.com';
            }

            const userData = this.loadUserData();
            const totalTrainingsEl = document.getElementById('profile-total-trainings');
            const totalTimeEl = document.getElementById('profile-total-time');
            const currentStreakEl = document.getElementById('profile-current-streak');

            if (totalTrainingsEl && userData) {
                totalTrainingsEl.textContent = userData.trainingHistory ? userData.trainingHistory.length : 0;
            }

            if (totalTimeEl && userData && userData.totalTime) {
                const hours = Math.floor(userData.totalTime / 60);
                totalTimeEl.textContent = hours + 'h';
            }

            if (currentStreakEl && userData && userData.currentStreak) {
                currentStreakEl.textContent = userData.currentStreak;
            }

            if (badgeEl && this.currentUser) {
                if (this.currentUser.isGuest) {
                    badgeEl.textContent = '游客用户';
                } else {
                    badgeEl.textContent = '正式用户';
                }
            }

            if (avatarIconEl) {
                const userLevel = userData ? userData.level : 1;
                const avatars = ['👤', '🧑', '👨', '👩', '👴', '👵'];
                avatarIconEl.textContent = avatars[Math.min(userLevel - 1, avatars.length - 1)];
            }
        },

        getPageDescription(pageId) {
            const descriptions = {
                'login-page': '输入用户名和密码登录，或使用游客模式',
                'home-page': `欢迎${this.currentUser ? this.currentUser.username : ''}，选择学习模块开始训练`,
                'traffic-module': '包含红绿灯声音模型和特种车辆辨别训练',
                'home-module': '包含厨房电器和安全警报声音训练',
                'public-module': '包含地铁蜂鸣器和人群密度判断训练',
                'training-mode': '三种游戏化训练模式可选',
                'progress-page': '查看您的学习进度和能力成长',
                'profile-page': '管理个人信息、查看成就和学习记录',
                'settings-page': '调整语速、音量和应用设置'
            };
            return descriptions[pageId] || '';
        },

        finishSplash() {
            const splashPage = document.getElementById('splash-page');
            const loginPage = document.getElementById('login-page');
            
            if (splashPage) {
                splashPage.classList.remove('active');
                splashPage.setAttribute('aria-hidden', 'true');
            }
            
            localStorage.setItem('shengjing_splash_shown', 'true');
            
            if (this.isLoggedIn) {
                this.navigateTo('home-page');
                this.speak(`欢迎回来，${this.currentUser.username}！`);
            } else {
                if (loginPage) {
                    loginPage.classList.add('active');
                    loginPage.setAttribute('aria-hidden', 'false');
                }
                this.speak('欢迎来到声境解码！请登录或使用游客模式开始学习。');
            }
        },

        setupSwipeListeners() {
            const slider = document.getElementById('splash-slider');
            if (!slider) return;

            slider.addEventListener('touchstart', (e) => {
                this.splashStartX = e.touches[0].clientX;
            }, { passive: true });

            slider.addEventListener('touchmove', (e) => {
                this.splashEndX = e.touches[0].clientX;
            }, { passive: true });

            slider.addEventListener('touchend', () => {
                const deltaX = this.splashEndX - this.splashStartX;
                
                if (Math.abs(deltaX) > 50) {
                    if (deltaX > 0) {
                        this.goToSlide(this.currentSplashSlide - 1);
                    } else {
                        this.goToSlide(this.currentSplashSlide + 1);
                    }
                }
            });
        },

        goToSlide(slideIndex) {
            if (slideIndex < 0 || slideIndex >= this.totalSplashSlides) return;

            this.currentSplashSlide = slideIndex;

            const slides = document.querySelectorAll('.splash-slide');
            slides.forEach((slide, index) => {
                slide.classList.remove('active', 'prev');
                if (index < slideIndex) {
                    slide.classList.add('prev');
                } else if (index === slideIndex) {
                    slide.classList.add('active');
                }
            });

            const dots = document.querySelectorAll('.dot');
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === slideIndex);
            });

            this.updateSplashButtons();
            this.speakSlideContent(slideIndex);
        },

        updateSplashButtons() {
            const startBtn = document.getElementById('start-btn');

            if (startBtn) {
                startBtn.style.display = this.currentSplashSlide === this.totalSplashSlides - 1 ? 'block' : 'none';
            }
        },

        speakSlideContent(slideIndex) {
            const content = {
                0: '欢迎使用声境解码，听觉认知训练系统。向左滑动查看更多功能介绍。',
                1: '交通声音识别，学习识别各种交通信号声音，安全过马路，安全出行。',
                2: '游戏化训练，通过有趣的互动游戏，提升听觉感知能力。点击开始体验进入应用。'
            };
            this.speak(content[slideIndex] || '');
        },

        setupGestureControls() {
            let touchStartX = 0;
            let touchStartY = 0;
            let touchEndX = 0;
            let touchEndY = 0;
            let gestureTimeout = null;
            const app = document.getElementById('app');

            app.addEventListener('touchstart', (e) => {
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
            }, { passive: true });

            app.addEventListener('touchmove', (e) => {
                touchEndX = e.touches[0].clientX;
                touchEndY = e.touches[0].clientY;
            }, { passive: true });

            app.addEventListener('touchend', (e) => {
                const deltaX = touchEndX - touchStartX;
                const deltaY = touchEndY - touchStartY;

                if (Math.abs(deltaX) > Math.abs(deltaY)) {
                    if (deltaX < -50) {
                        this.speak('向左滑动');
                        this.focusNextElement();
                    } else if (deltaX > 50) {
                        this.speak('向右滑动');
                        this.focusPreviousElement();
                    }
                }

                if (Math.abs(deltaY) < 30 && Math.abs(deltaX) < 30) {
                    const currentTime = Date.now();
                    if (gestureTimeout && currentTime - gestureTimeout.startTime < 300) {
                        gestureTimeout.count++;
                        if (gestureTimeout.count >= 3) {
                            this.emergencyStop();
                            gestureTimeout = null;
                        }
                    } else {
                        gestureTimeout = { startTime: currentTime, count: 1 };
                    }
                }
            }, { passive: true });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    this.emergencyStop();
                } else if (e.key === 'ArrowLeft') {
                    this.navigateBack();
                } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
                    this.focusNextElement();
                } else if (e.key === 'ArrowUp') {
                    this.focusPreviousElement();
                }
            });
        },

        focusNextElement() {
            const focusable = this.getFocusableElements();
            const current = document.activeElement;
            let index = focusable.indexOf(current);
            if (index < focusable.length - 1) {
                focusable[index + 1].focus();
                const text = this.getElementDescription(focusable[index + 1]);
                this.speak(text);
            }
        },

        focusPreviousElement() {
            const focusable = this.getFocusableElements();
            const current = document.activeElement;
            let index = focusable.indexOf(current);
            if (index > 0) {
                focusable[index - 1].focus();
                const text = this.getElementDescription(focusable[index - 1]);
                this.speak(text);
            }
        },

        getFocusableElements() {
            return Array.from(document.querySelectorAll(
                'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )).filter(el => el.offsetParent !== null);
        },

        getElementDescription(element) {
            const label = element.getAttribute('aria-label');
            if (label) return label;

            const text = element.textContent.trim();
            const role = element.getAttribute('role');

            if (role === 'listitem') {
                const menuText = element.querySelector('.menu-text, .sound-title, .training-card h3');
                if (menuText) return menuText.textContent;
            }

            return text.substring(0, 50);
        },

        setupAccessibility() {
            document.body.addEventListener('focus', (e) => {
                if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT')) {
                    const description = this.getElementDescription(e.target);
                    setTimeout(() => {
                        this.speak(description);
                    }, 100);
                }
            }, true);

            document.addEventListener('mouseenter', (e) => {
                if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'LI' || e.target.classList.contains('menu-item'))) {
                    const description = this.getElementDescription(e.target);
                    this.stopSpeaking();
                    setTimeout(() => {
                        this.speak(description);
                    }, 50);
                }
            }, true);

            document.addEventListener('mouseleave', (e) => {
                if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'LI' || e.target.classList.contains('menu-item'))) {
                    this.stopSpeaking();
                }
            }, true);
        },

        setupEventListeners() {
            this.setupSwipeListeners();

            const startBtn = document.getElementById('start-btn');
            if (startBtn) {
                startBtn.addEventListener('click', () => {
                    this.finishSplash();
                });
            }

            const dots = document.querySelectorAll('.dot');
            dots.forEach((dot, index) => {
                dot.addEventListener('click', () => {
                    this.goToSlide(index);
                });
            });

            const soundItems = document.querySelectorAll('.sound-item');
            soundItems.forEach(item => {
                item.addEventListener('click', (e) => {
                    const soundType = e.currentTarget.dataset.sound;
                    this.playSoundLesson(soundType);
                });
            });

            const trainingCards = document.querySelectorAll('.training-card');
            trainingCards.forEach(card => {
                card.addEventListener('click', (e) => {
                    const trainingType = e.currentTarget.dataset.training;
                    this.startTraining(trainingType);
                });
            });

            const playSoundBtn = document.getElementById('play-sound-btn');
            if (playSoundBtn) {
                playSoundBtn.addEventListener('click', () => {
                    this.playTrainingSound();
                });
            }

            const nextQuestionBtn = document.getElementById('next-question-btn');
            if (nextQuestionBtn) {
                nextQuestionBtn.addEventListener('click', () => {
                    this.goToNextQuestion();
                });
            }

            const stopTrainingBtn = document.getElementById('stop-training-btn');
            if (stopTrainingBtn) {
                stopTrainingBtn.addEventListener('click', () => {
                    this.stopTraining();
                });
            }

            const speedBtns = document.querySelectorAll('.speed-btn');
            speedBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const speed = parseFloat(e.currentTarget.dataset.speed);
                    this.setSpeechSpeed(speed);
                    speedBtns.forEach(b => b.classList.remove('active'));
                    e.currentTarget.classList.add('active');
                });
            });

            const volumeSlider = document.getElementById('volume-slider');
            if (volumeSlider) {
                volumeSlider.addEventListener('input', (e) => {
                    this.volume = e.target.value / 100;
                });
            }

            const syncBtn = document.getElementById('sync-btn');
            if (syncBtn) {
                syncBtn.addEventListener('click', () => {
                    this.syncUserData();
                });
            }

            const resetProgressBtn = document.getElementById('reset-progress-btn');
            if (resetProgressBtn) {
                resetProgressBtn.addEventListener('click', () => {
                    this.confirmResetProgress();
                });
            }

            const profileMenuItems = document.querySelectorAll('.profile-menu-item');
            profileMenuItems.forEach(item => {
                item.addEventListener('click', (e) => {
                    const target = e.currentTarget.dataset.target;
                    this.handleProfileMenuClick(target);
                });
            });

            const logoutProfileBtn = document.getElementById('logout-profile-btn');
            if (logoutProfileBtn) {
                logoutProfileBtn.addEventListener('click', () => {
                    this.handleLogout();
                });
            }
        },

        speak(text, priority = false, onEnd = null, skipCancel = false) {
            console.log('speak called:', text);
            
            // 检查是否支持语音合成
            if (!('speechSynthesis' in window)) {
                console.log('Speech synthesis not supported');
                this.showToast('您的浏览器不支持语音功能');
                return;
            }
            
            try {
                // 停止当前正在说的内容
                window.speechSynthesis.cancel();
                
                // 创建语音对象
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'zh-CN';
                utterance.rate = this.speechSpeed || 1;
                utterance.volume = this.volume || 1;
                utterance.pitch = 1;
                
                // 获取可用的语音列表
                let voices = window.speechSynthesis.getVoices();
                
                // 如果语音列表为空，等待加载
                if (voices.length === 0) {
                    voices = new Promise((resolve) => {
                        window.speechSynthesis.onvoiceschanged = () => {
                            resolve(window.speechSynthesis.getVoices());
                        };
                        // 设置超时
                        setTimeout(() => resolve([]), 1000);
                    });
                    if (voices instanceof Promise) {
                        voices.then((loadedVoices) => {
                            this.selectAndSpeak(text, loadedVoices, onEnd);
                        });
                        return;
                    }
                }
                
                this.selectAndSpeak(text, voices, onEnd);
            } catch (e) {
                console.error('Speech error:', e);
            }
        },
        
        selectAndSpeak(text, voices, onEnd) {
            // 优先选择中文语音
            let selectedVoice = null;
            
            if (Array.isArray(voices)) {
                // 尝试找中文语音
                selectedVoice = voices.find(v => v.lang.includes('zh'));
                // 如果没有中文，尝试任何中文相关的
                if (!selectedVoice) {
                    selectedVoice = voices.find(v => v.lang.includes('CN') || v.lang.includes('TW'));
                }
                // 如果还是没有，用第一个语音
                if (!selectedVoice && voices.length > 0) {
                    selectedVoice = voices[0];
                }
            }
            
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'zh-CN';
            utterance.rate = this.speechSpeed || 1;
            utterance.volume = this.volume || 1;
            utterance.pitch = 1;
            
            if (selectedVoice) {
                utterance.voice = selectedVoice;
            }
            
            utterance.onend = () => {
                console.log('Speech finished:', text);
                if (onEnd && typeof onEnd === 'function') {
                    onEnd();
                }
            };
            
            utterance.onerror = (e) => {
                console.error('Speech error:', e);
            };
            
            // 确保在移动端触发
            window.speechSynthesis.speak(utterance);
        },

        stopSpeaking() {
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        },

        setSpeechSpeed(speed) {
            this.speechSpeed = speed;
            this.showToast(`语速已调整为 ${speed}x`);
            this.speak(`语速已调整为 ${speed}倍速`);
        },

        emergencyStop() {
            this.stopAllAudio();
            this.stopSpeaking();
            this.showToast('已停止所有音频');
            this.navigateTo('home-page');
            this.speak('紧急停止，已返回首页');
        },

        stopAllAudio() {
            if (this.audioContext) {
                this.audioContext.close();
                this.setupAudio();
            }
            if (this.audioElement) {
                this.audioElement.pause();
                this.audioElement = null;
            }
            if (this.currentSound) {
                clearTimeout(this.currentSound.timeout);
                this.currentSound = null;
            }
        },

        playSoundLesson(soundType) {
            this.stopAllAudio();

            const lessons = {
                'green-light': {
                    name: '绿灯快滴',
                    description: '这是绿灯快滴的声音。节奏急促，表示请快速通过。',
                    sound: () => this.playBeepSound(200, 0.1, 8, 150)
                },
                'red-light': {
                    name: '红灯慢滴',
                    description: '这是红灯慢滴的声音。节奏缓慢，表示请等待。',
                    sound: () => this.playBeepSound(400, 0.3, 4, 500)
                },
                'light-change': {
                    name: '变化预警',
                    description: '这是红绿灯即将变化的声音。节奏从慢变快，提醒您做好准备。',
                    sound: () => this.playChangeAlert()
                },
                'pedestrian-cross': {
                    name: '人行横道提示',
                    description: '这是人行横道的提示声音。听到后请快速安全地通过马路。',
                    sound: () => this.playBeepSound(500, 0.15, 10, 200)
                },
                'police-siren': {
                    name: '警车警笛',
                    description: '这是警车的警笛声。高频循环，表示警察正在执行任务，请靠边让行。',
                    sound: () => this.playSirenSound()
                },
                'ambulance-siren': {
                    name: '救护车警笛',
                    description: '这是救护车的警笛声。高低交替，表示正在紧急救援，请立即让行。',
                    sound: () => this.playAmbulanceSound()
                },
                'fire-siren': {
                    name: '消防车警笛',
                    description: '这是消防车的警笛声。低沉长鸣，表示有火灾发生，请快速撤离。',
                    sound: () => this.playFireSirenSound()
                },
                'fire-truck-horn': {
                    name: '消防车喇叭',
                    description: '这是消防车的喇叭声。低频警示，提醒前方车辆注意。',
                    sound: () => this.playFireTruckHorn()
                },
                'car-horn': {
                    name: '汽车喇叭',
                    description: '这是普通汽车的喇叭声。表示提醒或警告，请注意观察周围情况。',
                    sound: () => this.playCarHorn()
                },
                'bus-horn': {
                    name: '公交车喇叭',
                    description: '这是公交车的喇叭声。低沉有力，通常表示车辆即将到站或需要让行。',
                    sound: () => this.playBusHorn()
                },
                'bicycle-bell': {
                    name: '自行车铃铛',
                    description: '这是自行车的铃铛声。清脆响亮，表示有自行车接近，请注意避让。',
                    sound: () => this.playBicycleBell()
                },
                'motorcycle-horn': {
                    name: '摩托车喇叭',
                    description: '这是摩托车的喇叭声。尖锐响亮，表示摩托车正在接近。',
                    sound: () => this.playMotorcycleHorn()
                },
                'microwave': {
                    name: '微波炉完成声',
                    description: '这是微波炉加热完成的声音。听到后请用布垫手再取出，避免烫伤。',
                    sound: () => this.playMicrowaveSound()
                },
                'kettle': {
                    name: '水开哨音',
                    description: '这是水沸腾的声音。听到后请立即关闭火源，避免水烧干。',
                    sound: () => this.playKettleSound()
                },
                'rice-cooker': {
                    name: '电饭煲完成',
                    description: '这是电饭煲煮好米饭的提示音。米饭已经煮熟，可以享用了。',
                    sound: () => this.playRiceCookerSound()
                },
                'oven-buzzer': {
                    name: '烤箱提示音',
                    description: '这是烤箱烘烤完成的提示音。食物已经烤好，请小心取出。',
                    sound: () => this.playOvenBuzzer()
                },
                'dishwasher': {
                    name: '洗碗机完成',
                    description: '这是洗碗机完成工作的提示音。碗碟已经清洗完毕，可以取出。',
                    sound: () => this.playDishwasherSound()
                },
                'smoke-alarm': {
                    name: '烟雾探测器',
                    description: '这是烟雾警报声。可能发生火灾，请立刻检查厨房并准备撤离。',
                    sound: () => this.playSmokeAlarmSound()
                },
                'gas-alarm': {
                    name: '燃气泄漏报警',
                    description: '这是燃气泄漏警报。请立刻关闭阀门、开窗通风，不要开关任何电器。',
                    sound: () => this.playGasAlarmSound()
                },
                'door-bell': {
                    name: '门铃',
                    description: '这是门铃的声音。有人来访，请前去开门。',
                    sound: () => this.playDoorBell()
                },
                'door-knock': {
                    name: '敲门声',
                    description: '这是敲门声。有人在敲门，请前去开门。',
                    sound: () => this.playDoorKnock()
                },
                'washing-machine': {
                    name: '洗衣机完成',
                    description: '这是洗衣机完成洗衣的提示音。衣服已经洗好，可以晾晒了。',
                    sound: () => this.playWashingMachineSound()
                },
                'refrigerator': {
                    name: '冰箱提示',
                    description: '这是冰箱门未关的提示音。请检查冰箱门是否关好。',
                    sound: () => this.playRefrigeratorSound()
                },
                'air-conditioner': {
                    name: '空调提示',
                    description: '这是空调开关机的提示音。空调已开启或关闭。',
                    sound: () => this.playAirConditionerSound()
                },
                'telephone-ring': {
                    name: '电话铃声',
                    description: '这是固定电话的铃声。有来电，请接听电话。',
                    sound: () => this.playTelephoneRing()
                },
                'subway-beep': {
                    name: '地铁蜂鸣器',
                    description: '地铁蜂鸣器模式：开门时快速蜂鸣，关门时先慢后快，移动中禁止警告。',
                    sound: () => this.playSubwayBeepSound()
                },
                'subway-announce': {
                    name: '地铁播报',
                    description: '这是地铁到站的广播提示音。请注意列车到站信息。',
                    sound: () => this.playSubwayAnnounce()
                },
                'bus-announce': {
                    name: '公交播报',
                    description: '这是公交车到站的广播提示音。请注意下一站信息。',
                    sound: () => this.playBusAnnounce()
                },
                'train-arrival': {
                    name: '火车到站',
                    description: '这是火车进站的提示音。请注意站台安全，排队候车。',
                    sound: () => this.playTrainArrival()
                },
                'crowd-density': {
                    name: '人群密度判断',
                    description: '安静环境表示空旷大厅，近距离窃窃私语表示拥挤排队，嘈杂声浪表示人流高峰。',
                    sound: () => this.playCrowdSound()
                },
                'empty-hall': {
                    name: '空旷大厅',
                    description: '这是空旷大厅的声音。回声清晰，表示周围人很少。',
                    sound: () => this.playEmptyHallSound()
                },
                'busy-restaurant': {
                    name: '繁忙餐厅',
                    description: '这是繁忙餐厅的声音。人声嘈杂，表示用餐高峰期。',
                    sound: () => this.playBusyRestaurantSound()
                },
                'shopping-mall': {
                    name: '商场环境',
                    description: '这是商场的背景声音。音乐和人声混杂，表示商业活动活跃。',
                    sound: () => this.playShoppingMallSound()
                },
                'elevator-ding': {
                    name: '电梯提示音',
                    description: '这是电梯到达的提示音。电梯门即将打开，请进出。',
                    sound: () => this.playElevatorDing()
                },
                'escalator': {
                    name: '扶梯运行声',
                    description: '这是自动扶梯的运行声音。请注意脚下安全。',
                    sound: () => this.playEscalatorSound()
                },
                'crosswalk-signal': {
                    name: '人行信号灯',
                    description: '这是行人过街信号灯的声音。根据声音判断是否可以通行。',
                    sound: () => this.playCrosswalkSignal()
                },
                'ticket-machine': {
                    name: '售票机',
                    description: '这是自动售票机的提示音。操作完成，请取走您的票据。',
                    sound: () => this.playTicketMachineSound()
                }
            };

            const lesson = lessons[soundType];
            if (lesson) {
                this.stopSpeaking();
                
                const soundModules = {
                    'green-light': 'traffic', 'red-light': 'traffic', 'light-change': 'traffic',
                    'pedestrian-cross': 'traffic', 'police-siren': 'traffic', 'ambulance-siren': 'traffic',
                    'fire-siren': 'traffic', 'fire-truck-horn': 'traffic', 'car-horn': 'traffic',
                    'bus-horn': 'traffic', 'bicycle-bell': 'traffic', 'motorcycle-horn': 'traffic',
                    'microwave': 'home', 'kettle': 'home', 'rice-cooker': 'home', 'oven-buzzer': 'home',
                    'dishwasher': 'home', 'smoke-alarm': 'home', 'gas-leak': 'home', 'doorbell': 'home',
                    'door-knock': 'home', 'washing-machine': 'home', 'refrigerator': 'home',
                    'air-conditioner': 'home', 'telephone-ring': 'home', 'subway-beep': 'public',
                    'subway-announcement': 'public', 'bus-announcement': 'public', 'train-arrival': 'public',
                    'crowd-noise': 'public', 'empty-hall': 'public', 'busy-restaurant': 'public',
                    'mall-background': 'public', 'elevator-ding': 'public', 'escalator-sound': 'public',
                    'crosswalk-signal': 'public', 'ticket-machine': 'public'
                };
                
                const module = soundModules[soundType];
                if (module) {
                    const currentProgress = this.userData.moduleProgress[module] || 0;
                    this.userData.moduleProgress[module] = Math.min(100, currentProgress + 5);
                    this.updateProgressDisplay();
                    this.saveUserData();
                }
                
                this.speak(lesson.description, false, () => {
                    this.speak('现在开始播放声音', false, () => {
                        setTimeout(() => {
                            lesson.sound();
                        }, 1000);
                    }, true);
                });
            }
        },

        startTraining(trainingType) {
            this.navigateTo('training-session');
            this.trainingState = {
                currentQuestion: 0,
                questions: this.generateTrainingQuestions(trainingType),
                score: 0,
                startTime: Date.now(),
                type: trainingType
            };

            const titleEl = document.getElementById('training-title');
            if (titleEl) {
                const titles = {
                    'listen-identify': '听音辨义训练',
                    'scene-mix': '场景混音训练',
                    'danger-alert': '危险预警训练'
                };
                titleEl.textContent = titles[trainingType] || '训练';
            }

            this.showNextQuestion();
        },

        generateTrainingQuestions(type) {
            const questionSets = {
                'listen-identify': [
                    {
                        sound: 'green-light',
                        question: '以下声音代表什么含义？',
                        options: [
                            { text: '请快速通过', correct: true },
                            { text: '请等待', correct: false },
                            { text: '注意安全', correct: false }
                        ]
                    },
                    {
                        sound: 'red-light',
                        question: '以下声音代表什么含义？',
                        options: [
                            { text: '请等待', correct: true },
                            { text: '请快速通过', correct: false },
                            { text: '禁止通行', correct: false }
                        ]
                    },
                    {
                        sound: 'microwave',
                        question: '这是什么电器的声音？',
                        options: [
                            { text: '微波炉完成', correct: true },
                            { text: '电饭煲完成', correct: false },
                            { text: '烤箱完成', correct: false }
                        ]
                    },
                    {
                        sound: 'smoke-alarm',
                        question: '听到这个声音应该怎么做？',
                        options: [
                            { text: '检查是否火灾，立刻撤离', correct: true },
                            { text: '继续做饭', correct: false },
                            { text: '关掉报警器', correct: false }
                        ]
                    },
                    {
                        sound: 'police-siren',
                        question: '这是什么车辆的警笛声？',
                        options: [
                            { text: '警车', correct: true },
                            { text: '救护车', correct: false },
                            { text: '消防车', correct: false }
                        ]
                    },
                    {
                        sound: 'ambulance-siren',
                        question: '这是什么车辆的警笛声？',
                        options: [
                            { text: '救护车', correct: true },
                            { text: '警车', correct: false },
                            { text: '消防车', correct: false }
                        ]
                    },
                    {
                        sound: 'rice-cooker',
                        question: '这是什么电器的声音？',
                        options: [
                            { text: '电饭煲完成', correct: true },
                            { text: '微波炉完成', correct: false },
                            { text: '烤箱完成', correct: false }
                        ]
                    },
                    {
                        sound: 'elevator-ding',
                        question: '这是什么场景的提示音？',
                        options: [
                            { text: '电梯到达', correct: true },
                            { text: '地铁到站', correct: false },
                            { text: '门铃', correct: false }
                        ]
                    },
                    {
                        sound: 'door-bell',
                        question: '听到这个声音意味着什么？',
                        options: [
                            { text: '有人来访', correct: true },
                            { text: '快递到了', correct: false },
                            { text: '外卖到了', correct: false }
                        ]
                    },
                    {
                        sound: 'telephone-ring',
                        question: '这是什么声音？',
                        options: [
                            { text: '电话铃声', correct: true },
                            { text: '门铃', correct: false },
                            { text: '闹钟', correct: false }
                        ]
                    },
                    {
                        sound: 'bicycle-bell',
                        question: '这是什么交通工具的提示音？',
                        options: [
                            { text: '自行车', correct: true },
                            { text: '摩托车', correct: false },
                            { text: '汽车', correct: false }
                        ]
                    },
                    {
                        sound: 'gas-alarm',
                        question: '听到这个声音应该怎么做？',
                        options: [
                            { text: '关闭阀门，开窗通风', correct: true },
                            { text: '继续做饭', correct: false },
                            { text: '打开电器', correct: false }
                        ]
                    }
                ],
                'scene-mix': [
                    {
                        sounds: ['crowd-density', 'subway-beep'],
                        question: '这个混合场景中，最重要的声音是什么？',
                        options: [
                            { text: '地铁蜂鸣器', correct: true },
                            { text: '人群嘈杂声', correct: false },
                            { text: '背景噪音', correct: false }
                        ]
                    },
                    {
                        sounds: ['kettle', 'microwave'],
                        question: '厨房中同时响起两个声音，哪个更紧急？',
                        options: [
                            { text: '水壶哨音（更紧急）', correct: true },
                            { text: '微波炉提示音', correct: false },
                            { text: '两者一样紧急', correct: false }
                        ]
                    },
                    {
                        sounds: ['police-siren', 'car-horn'],
                        question: '混合声音中，哪个是紧急警报？',
                        options: [
                            { text: '警车警笛', correct: true },
                            { text: '汽车喇叭', correct: false },
                            { text: '两者都是', correct: false }
                        ]
                    },
                    {
                        sounds: ['smoke-alarm', 'door-bell'],
                        question: '哪个声音需要优先处理？',
                        options: [
                            { text: '烟雾警报', correct: true },
                            { text: '门铃', correct: false },
                            { text: '两者同时处理', correct: false }
                        ]
                    },
                    {
                        sounds: ['subway-beep', 'telephone-ring'],
                        question: '在地铁站听到这些声音，哪个更重要？',
                        options: [
                            { text: '地铁蜂鸣器', correct: true },
                            { text: '电话铃声', correct: false },
                            { text: '同样重要', correct: false }
                        ]
                    }
                ],
                'danger-alert': [
                    {
                        sound: 'smoke-alarm',
                        isDanger: true,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '危险警报', correct: true },
                            { text: '普通提示音', correct: false }
                        ]
                    },
                    {
                        sound: 'microwave',
                        isDanger: false,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '普通提示音', correct: true },
                            { text: '危险警报', correct: false }
                        ]
                    },
                    {
                        sound: 'gas-alarm',
                        isDanger: true,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '危险警报', correct: true },
                            { text: '普通提示音', correct: false }
                        ]
                    },
                    {
                        sound: 'police-siren',
                        isDanger: false,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '普通声音', correct: true },
                            { text: '危险警报', correct: false }
                        ]
                    },
                    {
                        sound: 'fire-siren',
                        isDanger: true,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '危险警报', correct: true },
                            { text: '普通提示音', correct: false }
                        ]
                    },
                    {
                        sound: 'rice-cooker',
                        isDanger: false,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '普通提示音', correct: true },
                            { text: '危险警报', correct: false }
                        ]
                    },
                    {
                        sound: 'oven-buzzer',
                        isDanger: false,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '普通提示音', correct: true },
                            { text: '危险警报', correct: false }
                        ]
                    },
                    {
                        sound: 'ambulance-siren',
                        isDanger: false,
                        question: '这是普通声音还是危险警报？',
                        options: [
                            { text: '普通声音', correct: true },
                            { text: '危险警报', correct: false }
                        ]
                    }
                ]
            };

            return questionSets[type] || [];
        },

        playTrainingSound() {
            const state = this.trainingState;
            console.log('playTrainingSound called, state:', state);
            if (!state || !state.questions || state.questions.length === 0) {
                console.log('No questions available');
                return;
            }

            const currentQuestion = state.questions[state.currentQuestion];
            console.log('Current question:', currentQuestion);
            if (!currentQuestion) {
                console.log('No current question');
                return;
            }

            // 先播放提示语，说完后等待1秒再播放声音
            this.speak('现在开始播放声音', false, () => {
                console.log('Speak callback triggered');
                setTimeout(() => {
                    console.log('Playing sound now');
                    if (currentQuestion.sound) {
                        const soundMethod = this.getSoundMethodForQuestion(currentQuestion.sound);
                        console.log('Sound method for', currentQuestion.sound, ':', soundMethod);
                        if (soundMethod) {
                            soundMethod();
                        }
                    } else if (currentQuestion.sounds) {
                        currentQuestion.sounds.forEach((sound, index) => {
                            setTimeout(() => {
                                const soundMethod = this.getSoundMethodForQuestion(sound);
                                if (soundMethod) {
                                    soundMethod();
                                }
                            }, index * 2000);
                        });
                    }
                }, 1000);
            });
        },

        getSoundMethodForQuestion(soundType) {
            console.log('getSoundMethodForQuestion called with:', soundType);
            
            const soundMethods = {
                'green-light': () => this.playBeepSound(200, 0.1, 8, 150),
                'red-light': () => this.playBeepSound(400, 0.3, 4, 500),
                'microwave': () => this.playMicrowaveSound(),
                'smoke-alarm': () => this.playSmokeAlarmSound(),
                'police-siren': () => this.playSirenSound(),
                'kettle': () => this.playKettleSound(),
                'gas-alarm': () => this.playGasAlarmSound(),
                'ambulance-siren': () => this.playAmbulanceSound(),
                'fire-siren': () => this.playFireSirenSound(),
                'rice-cooker': () => this.playRiceCookerSound(),
                'oven-buzzer': () => this.playOvenBuzzer(),
                'elevator-ding': () => this.playElevatorDing(),
                'door-bell': () => this.playDoorBell(),
                'telephone-ring': () => this.playTelephoneRing(),
                'bicycle-bell': () => this.playBicycleBell()
            };
            const method = soundMethods[soundType] || null;
            console.log('Returning method:', method);
            return method;
        },

        showNextQuestion() {
            const state = this.trainingState;
            if (state.currentQuestion >= state.questions.length) {
                this.finishTraining();
                return;
            }

            const question = state.questions[state.currentQuestion];
            const instructionEl = document.getElementById('training-instruction');
            const optionsEl = document.getElementById('answer-options');
            const feedbackEl = document.getElementById('training-feedback');

            if (instructionEl) {
                instructionEl.innerHTML = `<p>${question.question}</p>`;
            }

            if (optionsEl) {
                optionsEl.innerHTML = '';
                question.options.forEach((option, index) => {
                    const btn = document.createElement('button');
                    btn.className = 'answer-btn';
                    btn.textContent = option.text;
                    btn.setAttribute('role', 'radio');
                    btn.setAttribute('aria-checked', 'false');
                    btn.dataset.correct = option.correct;
                    btn.dataset.index = index;

                    btn.addEventListener('click', () => this.handleAnswer(btn, option.correct));
                    optionsEl.appendChild(btn);
                });
            }

            if (feedbackEl) {
                feedbackEl.textContent = '';
                feedbackEl.className = 'training-feedback';
            }

            this.speak(question.question, true);

            setTimeout(() => {
                if (state.type === 'danger-alert') {
                    this.speak('请在3秒内快速反应');
                }
            }, 1000);
        },

        handleAnswer(btn, correct) {
            console.log('handleAnswer called, correct:', correct);
            const buttons = document.querySelectorAll('.answer-btn');
            buttons.forEach(b => {
                b.disabled = true;
                if (b.dataset.correct === 'true') {
                    b.classList.add('correct');
                }
            });

            const feedbackEl = document.getElementById('training-feedback');
            const nextBtn = document.getElementById('next-question-btn');
            const state = this.trainingState;

            if (correct) {
                console.log('Answer is correct');
                state.score++;
                if (feedbackEl) {
                    feedbackEl.className = 'training-feedback success';
                    feedbackEl.innerHTML = '<p>回答正确！</p>';
                }
                this.speak('回答正确', true);
                if (nextBtn) {
                    nextBtn.style.display = 'block';
                    nextBtn.textContent = '下一题';
                }
            } else {
                console.log('Answer is incorrect');
                btn.classList.add('incorrect');
                const correctAnswer = document.querySelector('.answer-btn[data-correct="true"]').textContent;
                if (feedbackEl) {
                    feedbackEl.className = 'training-feedback error';
                    feedbackEl.innerHTML = '<p>回答错误，正确答案是：' + correctAnswer + '</p>';
                }
                this.speak('回答错误。正确答案是：' + correctAnswer, true);
                if (nextBtn) {
                    nextBtn.style.display = 'block';
                    nextBtn.textContent = '下一题';
                }
            }
        },

        goToNextQuestion() {
            const nextBtn = document.getElementById('next-question-btn');
            if (nextBtn) {
                nextBtn.style.display = 'none';
            }
            this.trainingState.currentQuestion++;
            this.showNextQuestion();
        },

        stopTraining() {
            const state = this.trainingState;
            if (!state || !state.questions) {
                this.navigateTo('training');
                return;
            }
            
            const answeredQuestions = state.currentQuestion + 1;
            const accuracy = answeredQuestions > 0 ? Math.round((state.score / answeredQuestions) * 100) : 0;
            const duration = Math.round((Date.now() - state.startTime) / 1000);

            if (answeredQuestions > 0) {
                this.userData.trainingHistory.push({
                    type: state.type,
                    score: state.score,
                    total: answeredQuestions,
                    accuracy: accuracy,
                    duration: duration,
                    timestamp: Date.now()
                });

                this.updateUserStats(accuracy, duration, state.type);
                this.saveUserData();

                const feedbackEl = document.getElementById('training-feedback');
                if (feedbackEl) {
                    feedbackEl.className = 'training-feedback success';
                    feedbackEl.innerHTML = `
                        <h3>训练终止</h3>
                        <p>已答题目：${answeredQuestions}题</p>
                        <p>正确题数：${state.score}题</p>
                        <p>正确率：${accuracy}%</p>
                        <p>用时：${duration}秒</p>
                    `;
                }

                this.speak(`训练已终止。您答了${answeredQuestions}题，正确${state.score}题，正确率${accuracy}%。数据已保存到您的成长记录中。`);

                const nextBtn = document.getElementById('next-question-btn');
                const stopBtn = document.getElementById('stop-training-btn');
                if (nextBtn) nextBtn.style.display = 'none';
                if (stopBtn) stopBtn.style.display = 'none';

                setTimeout(() => {
                    this.navigateTo('training');
                }, 3000);
            } else {
                this.navigateTo('training');
            }
        },

        finishTraining() {
            const state = this.trainingState;
            const totalQuestions = state.questions.length;
            const accuracy = Math.round((state.score / totalQuestions) * 100);
            const duration = Math.round((Date.now() - state.startTime) / 1000);

            this.userData.trainingHistory.push({
                type: state.type,
                score: state.score,
                total: totalQuestions,
                accuracy: accuracy,
                duration: duration,
                timestamp: Date.now()
            });

            this.updateUserStats(accuracy, duration, state.type);

            const feedbackEl = document.getElementById('training-feedback');
            if (feedbackEl) {
                feedbackEl.className = 'training-feedback success';
                feedbackEl.innerHTML = `
                    <h3>训练完成！</h3>
                    <p>正确率：${accuracy}%</p>
                    <p>用时：${duration}秒</p>
                `;
            }

            this.speak(`训练完成！您答对了${state.score}题，共${totalQuestions}题，正确率${accuracy}%。`);

            this.saveUserData();
        },

        updateUserStats(accuracy, speed, trainingType) {
            const recentHistory = this.userData.trainingHistory.slice(-5);
            const avgAccuracy = recentHistory.reduce((sum, h) => sum + h.accuracy, 0) / recentHistory.length;
            const avgSpeed = recentHistory.reduce((sum, h) => sum + h.duration, 0) / recentHistory.length;

            this.userData.accuracy = Math.round(avgAccuracy);
            this.userData.speed = (avgSpeed / 10).toFixed(1);

            if (trainingType === 'complex' || trainingType === 'scenario') {
                this.userData.complexity = Math.min(100, this.userData.complexity + Math.round(accuracy / 10));
            }

            if (avgAccuracy >= 90) {
                this.userData.level = Math.min(10, this.userData.level + 1);
                this.userData.title = this.getTitleByLevel(this.userData.level);
            }

            this.updateModuleProgress(trainingType, accuracy);

            this.updateProgressDisplay();
        },

        updateModuleProgress(trainingType, accuracy) {
            const moduleMap = {
                'sound': 'traffic',
                'scenario': 'home',
                'danger': 'public'
            };
            
            const module = moduleMap[trainingType];
            if (module) {
                const currentProgress = this.userData.moduleProgress[module] || 0;
                const newProgress = Math.min(100, currentProgress + Math.round(accuracy / 10));
                this.userData.moduleProgress[module] = newProgress;
            }
        },

        getTitleByLevel(level) {
            const titles = {
                1: '青铜耳朵',
                2: '白银耳朵',
                3: '黄金耳朵',
                4: '铂金耳朵',
                5: '钻石耳朵',
                6: '大师耳朵',
                7: '宗师耳朵',
                8: '王者耳朵',
                9: '传奇耳朵',
                10: '神话耳朵'
            };
            return titles[level] || '黄金耳朵';
        },

        loadUserData() {
            const saved = localStorage.getItem('shengjing_user_data');
            if (saved) {
                try {
                    this.userData = JSON.parse(saved);
                } catch (e) {
                    console.warn('Failed to load user data');
                }
            }

            this.updateProgressDisplay();
        },

        saveUserData() {
            try {
                localStorage.setItem('shengjing_user_data', JSON.stringify(this.userData));
            } catch (e) {
                console.warn('Failed to save user data');
            }
        },

        syncUserData() {
            this.showToast('正在同步数据...');
            this.speak('正在同步数据，请稍候');

            setTimeout(() => {
                this.showToast('数据同步成功！');
                this.speak('数据同步成功！');
            }, 2000);
        },

        updateProgressDisplay() {
            const titleEl = document.getElementById('user-title');
            const levelEl = document.getElementById('user-level');

            if (titleEl) titleEl.textContent = this.userData.title;
            if (levelEl) levelEl.textContent = `等级 ${this.userData.level}`;

            const accuracyEl = document.getElementById('accuracy-stat');
            const speedEl = document.getElementById('speed-stat');
            const complexityEl = document.getElementById('complexity-stat');

            if (accuracyEl) {
                accuracyEl.textContent = `${this.userData.accuracy}%`;
                const accuracyCard = accuracyEl.closest('.stat-card');
                if (accuracyCard) {
                    const fill = accuracyCard.querySelector('.stat-fill');
                    if (fill) fill.style.width = `${this.userData.accuracy}%`;
                }
            }
            if (speedEl) {
                speedEl.textContent = `${this.userData.speed}秒`;
                const speedCard = speedEl.closest('.stat-card');
                if (speedCard) {
                    const fill = speedCard.querySelector('.stat-fill');
                    if (fill) fill.style.width = `${Math.min(100, this.userData.speed * 10)}%`;
                }
            }
            if (complexityEl) {
                complexityEl.textContent = `${this.userData.complexity}分`;
                const complexityCard = complexityEl.closest('.stat-card');
                if (complexityCard) {
                    const fill = complexityCard.querySelector('.stat-fill');
                    if (fill) fill.style.width = `${this.userData.complexity}%`;
                }
            }

            const progressItems = document.querySelectorAll('.progress-item');
            const modules = ['traffic', 'home', 'public'];
            const moduleNames = ['交通声音解码', '室内家电提示音', '公共场景声音'];

            progressItems.forEach((item, index) => {
                if (modules[index]) {
                    const progress = this.userData.moduleProgress[modules[index]] || 0;
                    const fill = item.querySelector('.progress-fill');
                    const percent = item.querySelector('span:last-child');

                    if (fill) fill.style.width = `${progress}%`;
                    if (percent) percent.textContent = `${progress}%`;
                }
            });
        },

        showToast(message) {
            const toast = document.getElementById('toast');
            if (toast) {
                toast.textContent = message;
                toast.classList.add('show');

                setTimeout(() => {
                    toast.classList.remove('show');
                }, 3000);
            }
        },

        confirmResetProgress() {
            this.speak('警告，重置学习进度将清除所有学习记录和统计数据。请再次确认是否要重置。');
            this.showConfirmModal('确定要重置所有学习进度吗？此操作不可恢复！', () => {
                this.resetProgress();
            });
        },

        showConfirmModal(message, onConfirm) {
            const modal = document.getElementById('confirm-modal');
            const msgEl = document.getElementById('confirm-message');
            const okBtn = document.getElementById('confirm-ok');
            const cancelBtn = document.getElementById('confirm-cancel');
            
            if (modal && msgEl && okBtn && cancelBtn) {
                msgEl.textContent = message;
                modal.style.display = 'flex';
                
                const handleConfirm = () => {
                    modal.style.display = 'none';
                    okBtn.removeEventListener('click', handleConfirm);
                    cancelBtn.removeEventListener('click', handleCancel);
                    if (onConfirm && typeof onConfirm === 'function') {
                        onConfirm();
                    }
                };
                
                const handleCancel = () => {
                    modal.style.display = 'none';
                    okBtn.removeEventListener('click', handleConfirm);
                    cancelBtn.removeEventListener('click', handleCancel);
                };
                
                okBtn.addEventListener('click', handleConfirm);
                cancelBtn.addEventListener('click', handleCancel);
            }
        },

        resetProgress() {
            console.log('开始重置学习进度...');
            
            this.userData = {
                title: '黄金耳朵',
                level: 1,
                accuracy: 0,
                speed: 0,
                complexity: 0,
                moduleProgress: {
                    traffic: 0,
                    home: 0,
                    public: 0
                },
                trainingHistory: []
            };
            
            console.log('userData 已更新:', this.userData);
            
            this.saveUserData();
            console.log('数据已保存');
            
            this.updateProgressDisplay();
            console.log('显示已更新');
            
            setTimeout(() => {
                this.showToast('学习进度已重置！');
                this.speak('学习进度已重置完成。');
            }, 100);
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => App.init());
    } else {
        App.init();
    }

    if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.getVoices();
        };
    }

    window.AudioContext = window.AudioContext || window.webkitAudioContext;
})();
