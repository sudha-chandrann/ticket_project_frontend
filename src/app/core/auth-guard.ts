import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { Auth } from './auth';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(Auth).check().pipe(map((user) => (user ? true : router.parseUrl('/login'))));
};

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(Auth).check().pipe(map((user) => (user ? router.parseUrl('/') : true)));
};

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(Auth).check().pipe(map((user) => (user?.is_admin ? true : router.parseUrl('/'))));
};