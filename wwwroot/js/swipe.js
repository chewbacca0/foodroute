/**
 * Food Route - Swipe Functionality
 * Tinder-style card swiping with Hammer.js-like touch support
 */

class SwipeCards {
    constructor() {
        this.cardStack = document.getElementById('card-stack');
        this.likeBtn = document.getElementById('like-btn');
        this.nopeBtn = document.getElementById('nope-btn');
        this.counterValue = document.getElementById('counter-value');
        
        if (!this.cardStack) return;
        
        this.cards = Array.from(this.cardStack.querySelectorAll('.swipe-card'));
        this.currentCardIndex = this.cards.length - 1;
        
        this.init();
    }
    
    init() {
        this.setupCards();
        this.bindButtons();
        this.bindKeyboard();
    }
    
    setupCards() {
        this.cards.forEach((card, index) => {
            // Stack effect
            const offset = (this.cards.length - 1 - index) * 2;
            card.style.transform = `translateY(${offset}px) scale(${1 - offset * 0.01})`;
            card.style.zIndex = index;
            
            if (index === this.currentCardIndex) {
                this.bindTouchEvents(card);
            }
        });
    }
    
    bindTouchEvents(card) {
        let startX = 0;
        let startY = 0;
        let currentX = 0;
        let isDragging = false;
        
        const onStart = (e) => {
            isDragging = true;
            const point = e.type.includes('mouse') ? e : e.touches[0];
            startX = point.clientX;
            startY = point.clientY;
            card.style.transition = 'none';
        };
        
        const onMove = (e) => {
            if (!isDragging) return;
            
            const point = e.type.includes('mouse') ? e : e.touches[0];
            currentX = point.clientX - startX;
            const currentY = point.clientY - startY;
            
            // Rotation based on drag distance
            const rotation = currentX * 0.1;
            
            card.style.transform = `translate(${currentX}px, ${currentY}px) rotate(${rotation}deg)`;
            
            // Show indicators
            const likeIndicator = card.querySelector('.like-indicator');
            const nopeIndicator = card.querySelector('.nope-indicator');
            
            if (currentX > 50) {
                likeIndicator.style.opacity = Math.min((currentX - 50) / 100, 1);
                nopeIndicator.style.opacity = 0;
            } else if (currentX < -50) {
                nopeIndicator.style.opacity = Math.min((-currentX - 50) / 100, 1);
                likeIndicator.style.opacity = 0;
            } else {
                likeIndicator.style.opacity = 0;
                nopeIndicator.style.opacity = 0;
            }
        };
        
        const onEnd = () => {
            if (!isDragging) return;
            isDragging = false;
            
            card.style.transition = 'transform 0.3s ease';
            
            const threshold = 100;
            
            if (currentX > threshold) {
                this.swipeRight(card);
            } else if (currentX < -threshold) {
                this.swipeLeft(card);
            } else {
                // Reset position
                this.resetCard(card);
            }
            
            currentX = 0;
        };
        
        // Mouse events
        card.addEventListener('mousedown', onStart);
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onEnd);
        
        // Touch events
        card.addEventListener('touchstart', onStart, { passive: true });
        card.addEventListener('touchmove', onMove, { passive: true });
        card.addEventListener('touchend', onEnd);
    }
    
    resetCard(card) {
        card.style.transform = 'translateY(0) scale(1)';
        card.querySelector('.like-indicator').style.opacity = 0;
        card.querySelector('.nope-indicator').style.opacity = 0;
    }
    
    swipeRight(card) {
        const foodId = card.dataset.foodId;
        
        card.style.transition = 'transform 0.5s ease';
        card.style.transform = 'translate(150%, 0) rotate(30deg)';
        
        // Send like to server
        this.sendSwipe(foodId, true);
        
        setTimeout(() => {
            card.remove();
            this.updateStack();
        }, 500);
    }
    
    swipeLeft(card) {
        const foodId = card.dataset.foodId;
        
        card.style.transition = 'transform 0.5s ease';
        card.style.transform = 'translate(-150%, 0) rotate(-30deg)';
        
        // Send dislike to server
        this.sendSwipe(foodId, false);
        
        setTimeout(() => {
            card.remove();
            this.updateStack();
        }, 500);
    }
    
    updateStack() {
        this.cards = Array.from(this.cardStack.querySelectorAll('.swipe-card'));
        this.currentCardIndex = this.cards.length - 1;
        
        if (this.currentCardIndex >= 0) {
            this.setupCards();
        } else {
            // No more cards
            this.showNoCardsMessage();
        }
    }
    
    showNoCardsMessage() {
        this.cardStack.innerHTML = `
            <div class="no-cards-message">
                <div class="message-icon">🎉</div>
                <h3>Tüm yemekleri gördünüz!</h3>
                <p>Seçimlerinize göre rotanızı oluşturun.</p>
            </div>
        `;
    }
    
    async sendSwipe(foodId, isLike) {
        const endpoint = isLike ? '/Wizard/Like' : '/Wizard/Dislike';
        
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ foodItemId: parseInt(foodId) })
            });
            
            const data = await response.json();
            
            if (data.success && isLike && this.counterValue) {
                this.counterValue.textContent = data.likedCount;
                this.animateCounter();
            }
        } catch (error) {
            console.error('Swipe error:', error);
        }
    }
    
    animateCounter() {
        const counter = document.getElementById('liked-counter');
        counter.style.transform = 'scale(1.2)';
        setTimeout(() => {
            counter.style.transform = 'scale(1)';
        }, 200);
    }
    
    bindButtons() {
        if (this.likeBtn) {
            this.likeBtn.addEventListener('click', () => {
                if (this.currentCardIndex >= 0) {
                    const card = this.cards[this.currentCardIndex];
                    this.swipeRight(card);
                }
            });
        }
        
        if (this.nopeBtn) {
            this.nopeBtn.addEventListener('click', () => {
                if (this.currentCardIndex >= 0) {
                    const card = this.cards[this.currentCardIndex];
                    this.swipeLeft(card);
                }
            });
        }
    }
    
    bindKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (this.currentCardIndex < 0) return;
            
            const card = this.cards[this.currentCardIndex];
            
            if (e.key === 'ArrowRight') {
                this.swipeRight(card);
            } else if (e.key === 'ArrowLeft') {
                this.swipeLeft(card);
            }
        });
    }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    new SwipeCards();
});
