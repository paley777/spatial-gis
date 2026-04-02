import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Kiosk } from './kiosk.entity'; // <--- TAMBAHKAN INI
import { KioskController } from './kiosk.controller'; // <--- TAMBAHKAN INI

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'admin', 
      database: 'merchanthub_db',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true, 
    }),
    // PENTING: Daftarkan Entity Kiosk agar Repository-nya bisa dipakai
    TypeOrmModule.forFeature([Kiosk]), // <--- TAMBAHKAN INI
  ],
  controllers: [AppController, KioskController], // <--- TAMBAHKAN KioskController DI SINI
  providers: [AppService],
})
export class AppModule {}