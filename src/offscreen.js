const chime = new Audio('sounds/chime.wav');
chime.volume = 1;
chime.addEventListener('ended', () => window.close());
chime.play().catch(() => window.close());
