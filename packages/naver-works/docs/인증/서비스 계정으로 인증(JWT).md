# 서비스 계정으로 인증(JWT)

NAVER WORKS API 2.0를 이용하려면 OAuth를 기반으로 하는 사용자의 승인이 필요하다. 하지만 이 방법으로는 조직 연동이나 안부 확인처럼 구성원이 작성한 데이터에 접근하는 클라이언트 앱을 작성할 때 현실적으로 어려움이 따른다. 이런 경우 서비스 계정(service account)라는 가상 계정을 이용할 수 있다.

서비스 계정을 이용하면 클라이언트 앱에서 구성원이 작성한 데이터에 해당 구성원의 승인 없이 접근할 수 있다. 관리자는 클라이언트 앱에서 서비스 계정을 생성한 후, 구성원 또는 관리자의 사용 권한을 위임받아 대신 접근하는 형태로 사용할 수 있다.

발급한 서비스 계정은 아래와 같은 특징을 가지고 있다.

- 성: [SERVICE]
- 이름: 앱 이름
- ID: "serviceaccount"로 끝남
- 서비스 계정은 일종의 가상 계정으로 과금되지 않는다.
- 서비스 계정은 API 사용을 제외하고 구성원 목록, 조직도, 검색 결과 등 서비스 화면에서 사용될 수 없다.
- 하나의 클라이언트 앱에서 하나의 서비스 계정을 발급받을 수 있다.
- 서비스 계정 발급과 동시에 권한 위임이 이루어진다.
- 서비스 계정으로 사용할 수 없는 API가 있다.
- Path 파라미터의 userId에 me키워드를 사용할 수 없다.

서비스 계정으로 API를 사용할 때, JWT(JSON Web Token)를 사용하여 구성원 계정과 같은 수준으로 인증할 수 있다. 서비스 계정은 발급받은 클라이언트 앱에서만 사용할 수 있으며, 각 API 요청 헤더에 Bearer 토큰으로 포함해야 한다.

Developer Console에서 JWT로 인증하는 데 필요한 서비스 계정과 개인 키(private key)를 제공한다. 클라이언트 앱의 기본 정보를 입력한 후 서비스 계정과 개인 키를 발급받을 수 있다. 서비스 계정을 발급하면 관리자에게 알림이 전송된다.

서비스 계정을 사용하여 요청을 승인하는 중 오류가 발생하면 JWT 오류 코드를 참조한다.

## 서비스 계정으로 사용할 수 없는 API

아래는 매우 민감한 사용자 정보를 다루므로 서비스 계정으로 사용할 수 없다.

| Scopes | APIs |
|---|---|
| group.note<br>group.note.read | /groups/{groupId}/note* |
| mail<br>mail.read | /users/{userId}/mail*<br>단, 메일 마이그레이션 및 포워딩은 권한을 위임받아 가능하다. |
| file<br>file.read | /users/{userId}/drive*<br>/sharedrives*<br>/groups/{groupId}/folder* |
| group.folder<br>group.folder.read | /groups/{groupId}/folder* |
| task<br>task.read | /tasks*<br>/users/{userId}/tasks*<br>/users/{userId}/task-categories* |
| form<br>form.read | /forms* |

## 인증 흐름

서비스 계정을 사용한 인증 과정은 다음과 같다.

### 서비스 계정을 사용한 토큰 발급 과정

1. **준비**

먼저 Developer Console에 클라이언트 OAuth 앱을 등록하고 아래와 같은 정보를 발급한다.

- Client ID
- Client Secret
- Service Account
- Private Key

토큰을 발급받으려면 아래와 같은 절차를 실행해야 한다.

- JWT 생성(RFC-7519)
- JWT 전자 서명(RFC-7515)
- NAVER WORKS 인증 서버로 토큰 요청(RFC-7523)

1. **JWT 생성**

JWT는 다음과 같은 형식을 만족해야 한다.

헤더에 RSA SHA-256 알고리즘을 명시해야 한다.

```json
{"alg":"RS256","typ":"JWT"}
```

이 값을 BASE64 URL 인코딩하면 다음과 같다.

```text
eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9
```

JSON 클레임 세트의 정보는 다음과 같다.

| 파라미터 | 설명 |
|---|---|
| iss | Developer Console에서 발급받은 앱의 client ID |
| sub | 서비스 계정명(메일 주소 형식) |
| iat | JWT 생성 시간.<br>Unix time으로 나타내며, 단위는 초(sec)이다. |
| exp | JWT 만료 시간.<br>최장 60분 후까지 지정 가능<br>Unix time으로 나타내며, 단위는 초(sec)이다. |

예를 들어, 다음과 같은 상황을 가정해 보자.

- Client ID: abcd
- 서비스 계정: <46c4f281f81148c9b846c59262ae5888@example.com>
- JWT 생성 시간: 2021-10-20 15:29:18
- JWT 만료 시간: 2021-10-20 16:29:18(1시간 후 만료)

JSON 형식으로 나타내면 다음과 같다.

```json
{
  "iss":"abcd",
  "sub":"46c4f281f81148c9b846c59262ae5888@example.com",
  "iat":1634711358,
  "exp":1634714958
}
```

이 값을 BASE64 인코딩하면 다음과 같다.

```text
eyJpc3MiOiJhYmNkIiwic3ViIjoiNDZjNGYyODFmODExNDhjOWI4NDZjNTkyNjJhZTU4ODhAZXhhbXBsZS5jb20iLCJpYXQiOjE2MzQ3MTEzNTgsImV4cCI6MTYzNDcxNDk1OH0
```

헤더와 클레임 세트를 점(.)으로 조합한 **{header BASE64 URL 인코딩}.{JSON Claim set BASE64 URL 인코딩}**은 다음과 같다.

```text
eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJhYmNkIiwic3ViIjoiNDZjNGYyODFmODExNDhjOWI4NDZjNTkyNjJhZTU4ODhAZXhhbXBsZS5jb20iLCJpYXQiOjE2MzQ3MTEzNTgsImV4cCI6MTYzNDcxNDk1OH0
```

1. **JWT 전자 서명(RFC-7515)**

전자 서명은 JWS(JSON Web Signature RFC-7515) 규약을 따른다.

앞서 생성했던 JWT 헤더와 본문의 바이트 배열(byte array)을 Developer Console에서 다운로드한 비밀 키로 RSA SHA-256 알고리즘(header에서 정의한 RS256)을 사용하여 암호화하고 BASE64 URL 인코딩한다.

위에서 만들어진 {header BASE64 URL 인코딩}.{JSON Claim set BASE64 URL 인코딩}을 전자 서명하여 BASE64 URL 인코딩한 {signature BASE64 URL 인코딩}은 다음과 같다.

```text
RqOaErJWZc_ZGijL5r0a892NnQL_zbkgchThW3j4pzG_qMqtOgex2odEs8JFsPfQ2c8_2BkaUMckNIN3C27t2RsbppJYl3nQr9w2Jb6x9LJR1Ym3pJVlpRvarracRwa00OgVc0mZ5dkn3B4I55GpKjZ3oOLfW7Xw0OAj8fEYCmWJmma3xQQrScJAUqN-jTZ7T3C6-ieVo3IhTRopzS5cru3ilQWekQ6-fRTPr8W4EV9B0u8wXhCxT90mlAYtebPvyovpPTNhi8Oq8rO_gVnpSMNkDtZ6p6OpC7_XG7ZcjUo7KRCxyPLe2-TmeWtV0jL5vqsjnlAznKtw5mPGOwpjVQ
```

최종적으로 완성된 JWT {header BASE64 URL 인코딩}.{JSON Claim set BASE64 URL 인코딩}.{signature BASE64 URL 인코딩}은 다음과 같다.

```text
eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJhYmNkIiwic3ViIjoiNDZjNGYyODFmODExNDhjOWI4NDZjNTkyNjJhZTU4ODhAZXhhbXBsZS5jb20iLCJpYXQiOjE2MzQ3MTEzNTgsImV4cCI6MTYzNDcxNDk1OH0.RqOaErJWZc_ZGijL5r0a892NnQL_zbkgchThW3j4pzG_qMqtOgex2odEs8JFsPfQ2c8_2BkaUMckNIN3C27t2RsbppJYl3nQr9w2Jb6x9LJR1Ym3pJVlpRvarracRwa00OgVc0mZ5dkn3B4I55GpKjZ3oOLfW7Xw0OAj8fEYCmWJmma3xQQrScJAUqN-jTZ7T3C6-ieVo3IhTRopzS5cru3ilQWekQ6-fRTPr8W4EV9B0u8wXhCxT90mlAYtebPvyovpPTNhi8Oq8rO_gVnpSMNkDtZ6p6OpC7_XG7ZcjUo7KRCxyPLe2-TmeWtV0jL5vqsjnlAznKtw5mPGOwpjVQ
```

이렇게 만들어진 JWT를 아래 토큰 요청에서 assertion 파라미터로 전달한다.

> **참고**
>
> JWT를 만들 때 사용할 수 있는 라이브러리가 있으므로 직접 만들지 말고 라이브러리를 사용하는 것을 권장한다.
>
> JAVA의 경우 다음과 같은 라이브러리를 사용할 수 있다.
>
> - <https://github.com/jwtk/jjwt>
> - <https://github.com/auth0/java-jwt>
> - <https://bitbucket.org/b_c/jose4j/wiki/Home>
> - <https://bitbucket.org/connect2id/nimbus-jose-jwt/wiki/Home>

1. **인증 서버로 토큰 요청**

### Request URL

```text
https://auth.worksmobile.com/oauth2/v2.0/token
```

### HTTP Method

POST

### Request Header

```text
content-Type: application/x-www-form-urlencoded; charset=UTF-8
```

### Request Body

| 파라미터 | 타입 | 필수 여부 | 설명 |
|---|---|---|---|
| assertion | String | Y | 생성한 JWT값 |
| grant_type | String | Y | "urn:ietf:params:oauth:grant-type:jwt-bearer"으로 고정 |
| client_id | String | Y | Developer Console에서 발급받은 앱의 client ID |
| client_secret | String | Y | Developer Console에서 발급받은 앱의 client secret |
| scope | String | Y | 사용할 API의 요청 범위 정보. 여러 개의 요청 범위를 사용하려면 쉼표(,)나 공백( )으로 연결한다 |

### Request Example

```bash
curl --location --request POST 'https://auth.worksmobile.com/oauth2/v2.0/token' \
--header 'Content-Type: application/x-www-form-urlencoded' \
--data-urlencode 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer' \
--data-urlencode 'client_id=U8KLIXz8W62ADwLteJxp' \
--data-urlencode 'client_secret=oRm3M_nBg6' \
--data-urlencode 'assertion=eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJhYmNkIiwic3ViIjoiNDZjNGYyODFmODExNDhjOWI4NDZjNTkyNjJhZTU4ODhAZXhhbXBsZS5jb20iLCJpYXQiOjE2MzQ3MTEzNTgsImV4cCI6MTYzNDcxNDk1OH0.RqOaErJWZc_ZGijL5r0a892NnQL_zbkgchThW3j4pzG_qMqtOgex2odEs8JFsPfQ2c8_2BkaUMckNIN3C27t2RsbppJYl3nQr9w2Jb6x9LJR1Ym3pJVlpRvarracRwa00OgVc0mZ5dkn3B4I55GpKjZ3oOLfW7Xw0OAj8fEYCmWJmma3xQQrScJAUqN-jTZ7T3C6-ieVo3IhTRopzS5cru3ilQWekQ6-fRTPr8W4EV9B0u8wXhCxT90mlAYtebPvyovpPTNhi8Oq8rO_gVnpSMNkDtZ6p6OpC7_XG7ZcjUo7KRCxyPLe2-TmeWtV0jL5vqsjnlAznKtw5mPGOwpjVQ' \
--data-urlencode 'scope=bot user.read'
```

### Response

| 속성 | 타입 | 설명 |
|---|---|---|
| access_token | String | Access Token |
| refresh_token | String | Refresh Token |
| token_type | String | Bearer |
| expires_in | String | Access Token의 유효 기간.<br>유효 기간은 Developer Console의 Token 설정 > Access Token 유효 기간의 설정에 따라 다르다.<br>• 1 hour(3600초)<br>• 24 hours(86400초)<br>설정된 유효 기간이 지나면 자동으로 만료된다. |
| scope | String | 토큰이 사용할 수 있는 API의 요청 범위. |

### Response Example

```json
{
  "access_token": "kr1AAABFNKyxc7xsVRQVKrTNFchiiMkQrfJMDM6whobYxfbO4fsF23mvuxRvSuMY57DG4uPI/NI4eNMSt8sroqpqFhe3HemLI3OvCar5FFfOQdqUBgqFA/MaHZVXHqsNJgoX7KaGwDTum+zhEyfwjGSrrJZfSoRpTHHrwny4F4UDEA1Lep3dVUUUKAIQHcq0TwCjiWkMnJAXMEFFfbdVzH3FCv+kpb2OH1NbYzL376fXLh3vMUlyRBXPTf3Lv0bK5NsvjR3BNMR3GSvVzjM59lR5ctBK8PvtTdmaHbVGXzJBHv+S3mp1UuD0szSuxCsWUrdCS7/PiWbQwM4++k+WM/bta5EB9v9s9YQGlyklE3fqhnYLGx/9jWanFgrvptCambOW8lv5A==",
  "refresh_token": "kr1AAAAVq8kTeVPKkD11iLMP1mTqzYOd2T/r2x6QoBM2P3D8X6FfDi9wG5Hepsmh/LVpo3n3d/jcP/rnhtEw1VOpU4MJnxHVzu1x5VhKRmG/o63HERu2bnMtFHQVsjhljcf5fpm+Q==",
  "scope": "bot",
  "token_type": "Bearer",
  "expires_in": 86400
}
```

> **주의**
>
> access_token을 발급받을 때 발급받은 시점과 토큰 정보를 같이 저장하고, API를 사용할 때 이 토큰의 유효성을 확인(발급 후 설정한 유효 기간이 경과하였는지 확인)하는 것을 권장한다.

## Access Token 갱신

Access Token이 만료될 경우, Refresh Token으로 재발급할 수 있다. 자세한 방법은 구성원 계정으로 인증(OAuth)을 참조한다.

## 토큰 만료

Access Token 또는 Refresh Token을 만료시킨다. 자세한 방법은 구성원 계정으로 인증(OAuth)을 참조한다.

## 토큰의 사용

발급받은 토큰은 API를 요청할 때 다음과 같이 사용한다.

> **주의**
>
> 요청 헤더에 Authorization 값으로 'Bearer'를 반드시 명시해야 한다. 'Bearer'와 'Token' 사이에 공백(space)을 빠트리지 않도록 주의한다.

```java
PostMethod method = new PostMethod(url);
method.setRequestHeader("Authorization", "Bearer AAAA5IdUiCj5emZowcf49VRu7qbb548g6aGE");
```

---

**참고:**

- Copyright © NAVER Cloud Corp.
