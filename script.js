const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        const scoreDisplay = document.getElementById('score-display');
        const livesDisplay = document.getElementById('lives-display');
        const gameOverScreen = document.getElementById('game-over-screen');
        const finalScoreText = document.getElementById('final-score');

        // Game Configuration
        let score = 0;
        let lives = 3;
        let isGameOver = false;
        let stars = [];
        let particles = [];
        let starSpawnTimer = 0;
        let starSpawnRate = 60; 
        let gameSpeedMultiplier = 1;

        // Bucket Settings (Based on 360x640 space)
        const bucket = {
            width: 70, // Slightly reduced to fit 360 width perfectly
            height: 30,
            x: 145, // Center: (360/2) - (70/2)
            y: 580, // Near bottom of 640 height
            speed: 7,
            isMovingLeft: false,
            isMovingRight: false
        };

        // Keyboard Controls
        window.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a') bucket.isMovingLeft = true;
            if (e.key === 'ArrowRight' || e.key === 'd') bucket.isMovingRight = true;
        });

        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a') bucket.isMovingLeft = false;
            if (e.key === 'ArrowRight' || e.key === 'd') bucket.isMovingRight = false;
        });

        // Dynamic Input Coordinate Mapper (Mouse)
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            // Maps actual displayed width to internal 360px grid
            const mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
            bucket.x = mouseX - bucket.width / 2;
        });

        // Dynamic Input Coordinate Mapper (Touch for Mobile)
        function handleTouch(e) {
            const rect = canvas.getBoundingClientRect();
            const touchX = ((e.touches[0].clientX - rect.left) / rect.width) * canvas.width;
            bucket.x = touchX - bucket.width / 2;
        }

        canvas.addEventListener('touchstart', (e) => { handleTouch(e); e.preventDefault(); }, { passive: false });
        canvas.addEventListener('touchmove', (e) => { handleTouch(e); e.preventDefault(); }, { passive: false });

        function drawStar(cx, cy, spikes, outerRadius, innerRadius) {
            let rot = Math.PI / 2 * 3;
            let x = cx;
            let y = cy;
            let step = Math.PI / spikes;

            ctx.beginPath();
            ctx.moveTo(cx, cy - outerRadius);
            for (let i = 0; i < spikes; i++) {
                x = cx + Math.cos(rot) * outerRadius;
                y = cy + Math.sin(rot) * outerRadius;
                ctx.lineTo(x, y);
                rot += step;

                x = cx + Math.cos(rot) * innerRadius;
                y = cy + Math.sin(rot) * innerRadius;
                ctx.lineTo(x, y);
                rot += step;
            }
            ctx.lineTo(cx, cy - outerRadius);
            ctx.closePath();
            ctx.fillStyle = '#ffdf00';
            ctx.fill();
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ffdf00';
        }

        function createBurst(x, y) {
            for (let i = 0; i < 8; i++) {
                particles.push({
                    x: x,
                    y: y,
                    vx: (Math.random() - 0.5) * 6,
                    vy: (Math.random() - 0.5) * 6 - 2,
                    alpha: 1,
                    size: Math.random() * 3 + 2
                });
            }
        }

        function resetGame() {
            score = 0;
            lives = 3;
            stars = [];
            particles = [];
            gameSpeedMultiplier = 1;
            starSpawnRate = 60;
            isGameOver = false;
            bucket.x = canvas.width / 2 - bucket.width / 2;
            gameOverScreen.style.display = 'none';
            scoreDisplay.textContent = `Score: ${score}`;
            livesDisplay.textContent = `Lives: ❤️❤️❤️`;
            loop();
        }

        function loop() {
            if (isGameOver) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.shadowBlur = 0; 

            if (bucket.isMovingLeft && bucket.x > 0) bucket.x -= bucket.speed;
            if (bucket.isMovingRight && bucket.x < canvas.width - bucket.width) bucket.x += bucket.speed;
            
            if (bucket.x < 0) bucket.x = 0;
            if (bucket.x > canvas.width - bucket.width) bucket.x = canvas.width - bucket.width;

            // Draw Bucket
            ctx.fillStyle = '#4e54c8';
            ctx.beginPath();
            ctx.roundRect(bucket.x, bucket.y, bucket.width, bucket.height, [0, 0, 15, 15]);
            ctx.fill();
            ctx.fillStyle = '#00d2ff';
            ctx.fillRect(bucket.x - 2, bucket.y, bucket.width + 4, 6);

            // Spawn Stars (Within 360 width)
            starSpawnTimer++;
            if (starSpawnTimer >= starSpawnRate) {
                starSpawnTimer = 0;
                stars.push({
                    x: Math.random() * (canvas.width - 30) + 15,
                    y: -20,
                    radius: 11,
                    speed: (Math.random() * 2 + 2) * gameSpeedMultiplier
                });
            }

            // Update & Draw Stars
            for (let i = stars.length - 1; i >= 0; i--) {
                let s = stars[i];
                s.y += s.speed;

                drawStar(s.x, s.y, 5, s.radius, s.radius / 2);
                ctx.shadowBlur = 0;

                // Collision Detection
                if (
                    s.y + s.radius >= bucket.y && 
                    s.y - s.radius <= bucket.y + 10 &&
                    s.x >= bucket.x && 
                    s.x <= bucket.x + bucket.width
                ) {
                    createBurst(s.x, s.y);
                    score += 10;
                    scoreDisplay.textContent = `Score: ${score}`;
                    
                    gameSpeedMultiplier += 0.025;
                    if (starSpawnRate > 25) starSpawnRate -= 1;

                    stars.splice(i, 1);
                    continue;
                }

                // Missed Star (640 height max)
                if (s.y - s.radius > canvas.height) {
                    lives--;
                    livesDisplay.textContent = `Lives: ${'❤️'.repeat(lives)}${'🖤'.repeat(3 - lives)}`;
                    stars.splice(i, 1);

                    if (lives <= 0) {
                        isGameOver = true;
                        finalScoreText.textContent = `Your Score: ${score}`;
                        gameOverScreen.style.display = 'flex';
                    }
                }
            }

            // Particles
            for (let i = particles.length - 1; i >= 0; i--) {
                let p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.alpha -= 0.03;
                if (p.alpha <= 0) {
                    particles.splice(i, 1);
                } else {
                    ctx.fillStyle = `rgba(255, 223, 0, ${p.alpha})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            requestAnimationFrame(loop);
        }

        loop();