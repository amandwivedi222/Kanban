// Mock Kafka implementation
// In production, replace with actual Kafka client
export class EventProducer {
  constructor() {
    this.events = [];
  }

  async publish(topic, event) {
    const eventData = {
      id: Date.now().toString(),
      topic,
      timestamp: new Date().toISOString(),
      ...event
    };
    
    this.events.push(eventData);
    console.log(`📡 Event published to ${topic}:`, eventData);
    
    // Simulate event processing
    setTimeout(() => {
      this.processEvent(eventData);
    }, 100);
  }

  processEvent(event) {
    console.log(`🔄 Processing event: ${event.type} for ${event.resource}`);
    
    // Simulate audit logging
    if (event.type.includes('created') || event.type.includes('updated') || event.type.includes('deleted')) {
      this.logAuditEvent(event);
    }
  }

  logAuditEvent(event) {
    console.log(`📋 Audit log: ${event.user} ${event.type} ${event.resource} (${event.resourceId})`);
  }

  getEvents() {
    return this.events;
  }
}

export const eventProducer = new EventProducer();