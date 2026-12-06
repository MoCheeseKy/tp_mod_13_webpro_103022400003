import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';

interface DemoUser {
  id: number;
  username: string;
  password: string;
}

@Injectable()
export class AuthService {
  private readonly users: DemoUser[] = [
    { id: 1, username: 'mahasiswa', password: 'password123' },
    { id: 2, username: 'admin', password: 'admin123' },
  ];

  constructor(private readonly jwtService: JwtService) {}

  async login(dto: LoginDto): Promise<{
    access_token: string;
    user: { id: number; username: string };
  }> {
    const user = this.users.find(
      (item) => item.username === dto.username && item.password === dto.password,
    );

    if (!user) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const payload = { sub: user.id, username: user.username };
    const access_token = await this.jwtService.signAsync(payload);

    return {
      access_token,
      user: {
        id: user.id,
        username: user.username,
      },
    };
  }
}
