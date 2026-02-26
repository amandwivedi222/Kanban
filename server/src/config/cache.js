// Mock Redis implementation
// In production, replace with actual Redis connection
export class Cache {
  constructor() {
    this.cache = new Map();
    this.timeouts = new Map();
  }

  async get(key) {
    const data = this.cache.get(key);
    return data ? JSON.parse(data) : null;
  }

  async set(key, value, ttlSeconds = 60) {
    this.cache.set(key, JSON.stringify(value));
    
    // Clear existing timeout
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key));
    }
    
    // Set new timeout
    const timeout = setTimeout(() => {
      this.cache.delete(key);
      this.timeouts.delete(key);
    }, ttlSeconds * 1000);
    
    this.timeouts.set(key, timeout);
  }

  async del(key) {
    this.cache.delete(key);
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key));
      this.timeouts.delete(key);
    }
  }

  async flush() {
    this.cache.clear();
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
  }
}

export const cache = new Cache();