import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { User } from '../models/user';
import { AuthResponse } from '../auth-response';
import { Trip } from '../models/trip';
import { TripSearchCriteria } from '../models/trip-recommendation';

@Injectable({
    providedIn: 'root'
})
export class TripDataService {
    private readonly baseUrl = 'http://localhost:3000/api';
    private readonly tripsUrl = `${this.baseUrl}/trips`;

    constructor(private http: HttpClient) { }

    public getTrips(): Observable<Trip[]> {
        return this.http.get<Trip[]>(this.tripsUrl);
    }

    public getFilteredTrips(criteria: TripSearchCriteria): Observable<Trip[]> {
        let params = new HttpParams();

        params = this.appendParam(params, 'keyword', criteria.keyword);
        params = this.appendParam(params, 'maxPrice', criteria.maxPrice);
        params = this.appendParam(params, 'minLength', criteria.minLength);
        params = this.appendParam(params, 'maxLength', criteria.maxLength);
        params = this.appendParam(params, 'startDate', criteria.startDate);
        params = this.appendParam(params, 'sortBy', criteria.sortBy);

        return this.http.get<Trip[]>(this.tripsUrl, { params: params });
    }

    public addTrip(formData: Trip): Observable<Trip> {
        return this.http.post<Trip>(this.tripsUrl, formData);
    }

    public getTrip(tripCode: string): Observable<Trip[]> {
        return this.http.get<Trip[]>(`${this.tripsUrl}/${tripCode}`);
    }

    public updateTrip(formData: Trip): Observable<Trip> {
        return this.http.put<Trip>(
            `${this.tripsUrl}/${formData.code}`,
            formData
        );
    }

    public login(user: User, passwd: string): Observable<AuthResponse> {
        return this.handleAuthAPICall('login', user, passwd);
    }

    public register(user: User, passwd: string): Observable<AuthResponse> {
        return this.handleAuthAPICall('register', user, passwd);
    }

    private handleAuthAPICall(
        endpoint: string,
        user: User,
        passwd: string
    ): Observable<AuthResponse> {
        const formData = {
            name: user.name,
            email: user.email,
            password: passwd
        };

        return this.http.post<AuthResponse>(
            `${this.baseUrl}/${endpoint}`,
            formData
        );
    }

    private appendParam(
        params: HttpParams,
        key: string,
        value: unknown
    ): HttpParams {
        if (value === null || value === undefined) {
            return params;
        }

        const safeValue = value.toString().trim();

        if (!safeValue) {
            return params;
        }

        if (key === 'sortBy' && safeValue === 'bestMatch') {
            return params;
        }

        return params.set(key, safeValue);
    }
}