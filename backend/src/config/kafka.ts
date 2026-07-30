import { Kafka, Producer, Consumer } from "kafkajs";

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID ?? "cineencode",
  brokers: [process.env.KAFKA_BROKER ?? "localhost:9092"],
});

let producer: Producer | null = null;
let consumer: Consumer | null = null;

export const getKafkaProducer = async (): Promise<Producer> => {
  if (!producer) {
    producer = kafka.producer();
    await producer.connect();
  }
  return producer;
};

export const getKafkaConsumer = async (groupId: string): Promise<Consumer> => {
  if (!consumer) {
    consumer = kafka.consumer({ groupId });
    await consumer.connect();
  }
  return consumer;
};

export const publishProgressEvent = async (jobId: string, payload: Record<string, unknown>): Promise<void> => {
  try {
    const prod = await getKafkaProducer();
    await prod.send({
      topic: "encoding-progress",
      messages: [
        {
          key: jobId,
          value: JSON.stringify({
            jobId,
            timestamp: new Date().toISOString(),
            ...payload,
          }),
        },
      ],
    });
  } catch (error) {
    console.error(`Failed to publish progress event to Kafka for job ${jobId}:`, error);
  }
};
