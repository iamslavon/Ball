using System.ComponentModel.DataAnnotations;

namespace Ball.Api.Controllers.Api;

public sealed record ChangeNicknameRequest([Required] string Nickname);
