import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });
  await app.listen(4001, '0.0.0.0');
  console.log('🤖 Chatbot démarré sur http://localhost:4001');
}
bootstrap();
