using System.ComponentModel.DataAnnotations;

namespace Ball.Api.Controllers.Api.Models;

public sealed record ChangeNicknameRequest([Required] string Nickname);
